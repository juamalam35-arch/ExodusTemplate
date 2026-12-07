/**
 * steering.js
 * Física 2D leve baseada em soma de vetores (Steering Behaviors).
 */

const Vec2 = {
  create(x = 0, y = 0) { return { x, y }; },
  add(a, b) { return { x: a.x + b.x, y: a.y + b.y }; },
  sub(a, b) { return { x: a.x - b.x, y: a.y - b.y }; },
  scale(a, s) { return { x: a.x * s, y: a.y * s }; },

  distSq(a, b) {
    const dx = a.x - b.x, dy = a.y - b.y;
    return dx * dx + dy * dy;
  },

  length(v) { return Math.sqrt(v.x * v.x + v.y * v.y); },

  normalize(v) {
    const len = Vec2.length(v);
    if (len < 1e-6) return { x: 0, y: 0 };
    return { x: v.x / len, y: v.y / len };
  },

  limit(v, max) {
    const len = Vec2.length(v);
    if (len > max) {
      const n = Vec2.normalize(v);
      return Vec2.scale(n, max);
    }
    return v;
  },

  clone(v) { return { x: v.x, y: v.y }; }
};

const Steering = {
  seek(pos, vel, target, maxSpeed) {
    const desired = Vec2.scale(Vec2.normalize(Vec2.sub(target, pos)), maxSpeed);
    return Vec2.sub(desired, vel);
  },

  flee(pos, vel, threat, maxSpeed) {
    const desired = Vec2.scale(Vec2.normalize(Vec2.sub(pos, threat)), maxSpeed);
    return Vec2.sub(desired, vel);
  },

  arrive(pos, vel, target, maxSpeed, slowRadiusSq = 2500) {
    const toTarget = Vec2.sub(target, pos);
    const dSq = toTarget.x * toTarget.x + toTarget.y * toTarget.y;
    let speed = maxSpeed;
    if (dSq < slowRadiusSq) {
      speed = maxSpeed * Math.max(0.15, dSq / slowRadiusSq);
    }
    const desired = Vec2.scale(Vec2.normalize(toTarget), speed);
    return Vec2.sub(desired, vel);
  },

  wander(entity, maxSpeed) {
    entity._wanderAngle = (entity._wanderAngle ?? Math.random() * Math.PI * 2)
      + (Math.random() - 0.5) * 0.5;
    const wanderForce = {
      x: Math.cos(entity._wanderAngle) * maxSpeed,
      y: Math.sin(entity._wanderAngle) * maxSpeed
    };
    return Vec2.sub(wanderForce, entity.vel);
  },

  applyForce(entity, force, maxForce, maxSpeed, dt) {
    const steer = Vec2.limit(force, maxForce);
    entity.vel = Vec2.add(entity.vel, Vec2.scale(steer, dt));
    entity.vel = Vec2.limit(entity.vel, maxSpeed);
    entity.pos = Vec2.add(entity.pos, Vec2.scale(entity.vel, dt));
  }
};
