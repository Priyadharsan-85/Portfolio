// Written by the 3D scene every frame, read by the DOM HUD. A plain object
// keeps the render loop free of React state updates.
export const journey = {
  s: 0, // 0..4, which stage the camera is at (fractional while travelling)
  altitudeKm: 360000,
  speedKms: 0,
  ready: false,
};
