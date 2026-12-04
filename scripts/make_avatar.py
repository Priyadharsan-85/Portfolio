"""Build the 3D hero avatar (colour cutout + depth map) from a single portrait.

Needs: pip install mediapipe opencv-python-headless scipy
Models (from storage.googleapis.com/mediapipe-models): selfie_multiclass_256x256.tflite, face_landmarker.task
Usage: python scripts/make_avatar.py public/profile.jpeg <models_dir> public/avatar
"""
import sys
import numpy as np
import cv2
from scipy import ndimage
from scipy.interpolate import griddata
import mediapipe as mp
from mediapipe.tasks.python import vision, BaseOptions

photo, models, out = sys.argv[1:4]
bgr = cv2.imread(photo)
rgb = cv2.cvtColor(bgr, cv2.COLOR_BGR2RGB)
H, W = rgb.shape[:2]
mpimg = mp.Image(image_format=mp.ImageFormat.SRGB, data=rgb)

# --- segmentation: 0 bg, 1 hair, 2 body-skin, 3 face-skin, 4 clothes, 5 accessories
seg = vision.ImageSegmenter.create_from_options(
    vision.ImageSegmenterOptions(
        base_options=BaseOptions(model_asset_path=f"{models}/selfie_multiclass_256x256.tflite"),
        output_confidence_masks=True,
        output_category_mask=True,
    )
)
res = seg.segment(mpimg)
conf = [np.squeeze(m.numpy_view()).astype(np.float32) for m in res.confidence_masks]
cat = res.category_mask.numpy_view().copy()
print("classes present:", np.unique(cat))

alpha = 1.0 - conf[0]
alpha = cv2.GaussianBlur(alpha, (0, 0), 1.2)
person = (alpha > 0.5).astype(np.uint8)
# keep the largest component only
n, lab = cv2.connectedComponents(person)
if n > 2:
    sizes = [(lab == i).sum() for i in range(1, n)]
    keep = 1 + int(np.argmax(sizes))
    person = (lab == keep).astype(np.uint8)
    alpha = alpha * ndimage.binary_dilation(person, iterations=6)

# --- base body volume: inflate the silhouette (distance transform -> rounded profile)
dist = cv2.distanceTransform(person, cv2.DIST_L2, 5)
dmax = dist.max()
body = np.sqrt(np.clip(dist / (0.55 * dmax), 0, 1))  # rounded, saturates in the middle
body = cv2.GaussianBlur(body, (0, 0), 9)

# hair puffs out a little; head region gets its own dome
hair = conf[1]
face_skin = conf[3]
head = np.clip(hair + face_skin, 0, 1)
head_mask = (head > 0.4).astype(np.uint8)
hd = cv2.distanceTransform(head_mask, cv2.DIST_L2, 5)
head_dome = np.sqrt(np.clip(hd / max(hd.max(), 1), 0, 1))
head_dome = cv2.GaussianBlur(head_dome, (0, 0), 7)

depth = 0.55 * body + 0.35 * head_dome

# --- face relief from the 478-point face mesh
lm = vision.FaceLandmarker.create_from_options(
    vision.FaceLandmarkerOptions(base_options=BaseOptions(model_asset_path=f"{models}/face_landmarker.task"), num_faces=1)
)
fr = lm.detect(mpimg)
if fr.face_landmarks:
    pts = np.array([[p.x * W, p.y * H, p.z * W] for p in fr.face_landmarks[0]])
    print("face landmarks:", len(pts))
    xs, ys, zs = pts[:, 0], pts[:, 1], pts[:, 2]
    zrel = -(zs - zs.max())  # bigger = closer to camera
    zrel = zrel / zrel.max()
    x0, x1 = int(xs.min()) - 4, int(xs.max()) + 4
    y0, y1 = int(ys.min()) - 4, int(ys.max()) + 4
    gy, gx = np.mgrid[y0:y1, x0:x1]
    zf = griddata(pts[:, :2], zrel, (gx, gy), method="cubic")
    hull = cv2.convexHull(pts[:, :2].astype(np.float32)).astype(np.int32)
    fmask = np.zeros((H, W), np.float32)
    cv2.fillConvexPoly(fmask, hull, 1.0)
    fmask = cv2.GaussianBlur(fmask, (0, 0), 10)
    face = np.zeros((H, W), np.float32)
    face[y0:y1, x0:x1] = np.nan_to_num(zf, nan=0.0)
    face = cv2.GaussianBlur(face, (0, 0), 2.5)
    # face sits proud of the head dome
    depth = depth + fmask * (0.32 * face + 0.08)
else:
    print("no face found")

depth = depth * cv2.GaussianBlur(person.astype(np.float32), (0, 0), 3)
depth = (depth - depth.min()) / (depth.max() - depth.min())

# --- crop to the person with some headroom
ys_, xs_ = np.where(person > 0)
pad = int(0.06 * H)
cy0, cy1 = max(0, ys_.min() - pad), H
cx0, cx1 = max(0, xs_.min() - pad), min(W, xs_.max() + pad)
# square-ish 3:4 crop centered on the person
cw = cx1 - cx0
ch = cy1 - cy0
target_w = int(ch * 0.75)
if target_w > cw:
    cx = (cx0 + cx1) // 2
    cx0 = max(0, cx - target_w // 2)
    cx1 = min(W, cx0 + target_w)
crop = (slice(cy0, cy1), slice(cx0, cx1))

# sky shows through the curls in the photo: pull bright hair pixels toward the real hair tone
hair_w = cv2.GaussianBlur(conf[1], (0, 0), 2)
gray = cv2.cvtColor(rgb, cv2.COLOR_RGB2GRAY).astype(np.float32)
dark_hair = rgb[(conf[1] > 0.7) & (gray < 55)]
if len(dark_hair) > 50:
    tone = np.median(dark_hair, axis=0).astype(np.float32)
    w = (np.clip((gray - 55) / 90, 0, 1) * hair_w)[..., None]
    rgb = (rgb.astype(np.float32) * (1 - w) + tone * w).astype(np.uint8)

# defringe: tighten the matte by ~2px and pull edge colours from inside the silhouette
a8 = (np.clip(alpha, 0, 1) * 255).astype(np.uint8)
a8 = cv2.erode(a8, np.ones((3, 3), np.uint8), iterations=2)
a8 = cv2.GaussianBlur(a8, (0, 0), 0.8)
inner = cv2.erode((a8 > 200).astype(np.uint8), np.ones((3, 3), np.uint8), iterations=1)
filled = cv2.inpaint(rgb, (1 - inner).astype(np.uint8) * 255, 3, cv2.INPAINT_TELEA)
edge = (a8 > 0) & (inner == 0)
rgb_out = rgb.copy()
rgb_out[edge] = filled[edge]
rgba = np.dstack([rgb_out, a8])[crop]
dep = (depth[crop] * 255).astype(np.uint8)

out_h = 1200
scale = out_h / rgba.shape[0]
size = (int(rgba.shape[1] * scale), out_h)
rgba = cv2.resize(rgba, size, interpolation=cv2.INTER_AREA)
dep = cv2.resize(dep, (size[0] // 2, out_h // 2), interpolation=cv2.INTER_AREA)
dep = cv2.GaussianBlur(dep, (0, 0), 1.0)

cv2.imwrite(f"{out}/me-color.webp", cv2.cvtColor(rgba, cv2.COLOR_RGBA2BGRA), [cv2.IMWRITE_WEBP_QUALITY, 88])
cv2.imwrite(f"{out}/me-depth.png", dep)
print("wrote", size, "crop", cx0, cx1, cy0, cy1)
