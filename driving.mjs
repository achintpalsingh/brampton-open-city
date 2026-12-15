// Reusable simulation, in metres. Heading zero points north (negative Z).
export const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
export function stepVehicle(car, input, dt, onRoad = true, tuning = {}) {
  const acceleration = input.forward ? tuning.acceleration || 7.8 : input.reverse ? -6 : 0;
  car.speed += acceleration * dt;
  const drag = input.brake ? 23 : input.forward || input.reverse ? .55 : 1.8;
  car.speed = Math.sign(car.speed) * Math.max(0, Math.abs(car.speed) - drag * dt);
  car.speed = clamp(car.speed, -8, onRoad ? input.boost ? tuning.maxSpeed || 39 : tuning.maxSpeed ? tuning.maxSpeed*.72 : 27 : 9);
  const targetSteer = (Number(input.right) - Number(input.left)) * .5;
  car.steer += (targetSteer - car.steer) * Math.min(1, dt * 7);
  car.heading += car.steer * car.speed / (3.7 + Math.abs(car.speed) * .13) * dt;
  const distance = car.speed * dt;
  car.x += Math.sin(car.heading) * distance;
  car.z -= Math.cos(car.heading) * distance;
  car.distance += Math.abs(distance);
  return car;
}
export function nearestOnSegment(x, z, a, b) {
  const dx = b.x - a.x, dz = b.z - a.z, length2 = dx * dx + dz * dz;
  const t = length2 ? clamp(((x - a.x) * dx + (z - a.z) * dz) / length2, 0, 1) : 0;
  return { x: a.x + dx * t, z: a.z + dz * t, distance: Math.hypot(x - a.x - dx * t, z - a.z - dz * t), t };
}
export function pointInPolygon(x, z, points) {
  let inside = false;
  for (let i = 0, j = points.length - 1; i < points.length; j = i++) {
    const a = points[i], b = points[j];
    if ((a.z > z) !== (b.z > z) && x < (b.x - a.x) * (z - a.z) / (b.z - a.z) + a.x) inside = !inside;
  }
  return inside;
}
