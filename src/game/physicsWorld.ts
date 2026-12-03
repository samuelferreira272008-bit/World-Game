import * as CANNON from 'cannon-es';

export interface RigidCrate {
  id: string;
  body: CANNON.Body;
  hp: number;
  maxHp: number;
  isSupplyDrop: boolean;
  looted: boolean;
}

export interface RigidBarrel {
  id: string;
  body: CANNON.Body;
  hp: number;
  exploded: boolean;
}

export interface RigidDebris {
  body: CANNON.Body;
  ttl: number;
  maxTtl: number;
}

export interface RigidGrenade {
  id: string;
  ownerId: string;
  body: CANNON.Body;
  fuseTimer: number;
  damage: number;
  radius: number;
}

export class ArenaPhysicsWorld {
  public world: CANNON.World;
  public defaultMat: CANNON.Material;
  public crates: RigidCrate[] = [];
  public barrels: RigidBarrel[] = [];
  public debris: RigidDebris[] = [];
  public grenades: RigidGrenade[] = [];
  private staticObstacles: Array<{ x: number; z: number; hw: number; hd: number; h: number }> = [];
  private waterZones: Array<{ x: number; z: number; hw: number; hd: number }> = [];

  constructor(gravityMultiplier = 1.0) {
    this.world = new CANNON.World({
      gravity: new CANNON.Vec3(0, -18.5 * gravityMultiplier, 0),
    });
    this.world.broadphase = new CANNON.SAPBroadphase(this.world);
    this.world.allowSleep = true;

    this.defaultMat = new CANNON.Material('arena');
    const contactMat = new CANNON.ContactMaterial(this.defaultMat, this.defaultMat, {
      friction: 0.42,
      restitution: 0.36,
    });
    this.world.addContactMaterial(contactMat);
    this.world.defaultContactMaterial = contactMat;

    const groundBody = new CANNON.Body({
      mass: 0,
      material: this.defaultMat,
      shape: new CANNON.Plane(),
    });
    groundBody.quaternion.setFromEuler(-Math.PI / 2, 0, 0);
    this.world.addBody(groundBody);
  }

  public addStaticBox(x: number, y: number, z: number, w: number, h: number, d: number) {
    const body = new CANNON.Body({
      mass: 0,
      material: this.defaultMat,
      shape: new CANNON.Box(new CANNON.Vec3(w / 2, h / 2, d / 2)),
      position: new CANNON.Vec3(x, y, z),
    });
    this.world.addBody(body);
    this.staticObstacles.push({ x, z, hw: w / 2, hd: d / 2, h });
  }

  public addWaterZone(x: number, z: number, w: number, d: number) {
    // Deep water blocks grounded actors & cars without blocking overhead bullets/grenades
    this.waterZones.push({ x, z, hw: w / 2, hd: d / 2 });
  }

  public addCrate(id: string, x: number, y: number, z: number, isSupplyDrop: boolean): RigidCrate {
    const body = new CANNON.Body({
      mass: isSupplyDrop ? 32 : 18,
      material: this.defaultMat,
      shape: new CANNON.Box(new CANNON.Vec3(0.68, 0.68, 0.68)),
      position: new CANNON.Vec3(x, y, z),
      linearDamping: 0.38,
      angularDamping: 0.48,
    });
    this.world.addBody(body);
    const crate: RigidCrate = {
      id,
      body,
      hp: isSupplyDrop ? 90 : 45,
      maxHp: isSupplyDrop ? 90 : 45,
      isSupplyDrop,
      looted: false,
    };
    this.crates.push(crate);
    return crate;
  }

  public addBarrel(id: string, x: number, z: number): RigidBarrel {
    const body = new CANNON.Body({
      mass: 22,
      material: this.defaultMat,
      shape: new CANNON.Cylinder(0.52, 0.52, 1.36, 10),
      position: new CANNON.Vec3(x, 0.68, z),
      linearDamping: 0.4,
      angularDamping: 0.5,
    });
    this.world.addBody(body);
    const barrel: RigidBarrel = { id, body, hp: 32, exploded: false };
    this.barrels.push(barrel);
    return barrel;
  }

  public spawnGrenade(
    id: string,
    ownerId: string,
    x: number,
    y: number,
    z: number,
    vx: number,
    vy: number,
    vz: number,
    damage: number,
    radius: number,
  ): RigidGrenade {
    const body = new CANNON.Body({
      mass: 2.2,
      material: this.defaultMat,
      shape: new CANNON.Sphere(0.24),
      position: new CANNON.Vec3(x, y, z),
      linearDamping: 0.12,
      angularDamping: 0.25,
    });
    body.velocity.set(vx, vy, vz);
    body.angularVelocity.set(Math.random() * 8, Math.random() * 8, Math.random() * 8);
    this.world.addBody(body);
    const g: RigidGrenade = { id, ownerId, body, fuseTimer: 1.35, damage, radius };
    this.grenades.push(g);
    return g;
  }

  public spawnDebrisBurst(x: number, y: number, z: number, count: number, impulseScale = 9) {
    for (let i = 0; i < count; i++) {
      if (this.debris.length > 48) {
        const oldest = this.debris.shift();
        if (oldest) this.world.removeBody(oldest.body);
      }
      const body = new CANNON.Body({
        mass: 1.4,
        material: this.defaultMat,
        shape: new CANNON.Box(new CANNON.Vec3(0.2, 0.14, 0.2)),
        position: new CANNON.Vec3(
          x + (Math.random() - 0.5) * 0.8,
          y + 0.3 + Math.random() * 0.5,
          z + (Math.random() - 0.5) * 0.8,
        ),
        linearDamping: 0.22,
        angularDamping: 0.2,
      });
      const angle = Math.random() * Math.PI * 2;
      const spd = impulseScale * (0.55 + Math.random() * 0.8);
      body.velocity.set(Math.cos(angle) * spd, 4 + Math.random() * 7, Math.sin(angle) * spd);
      body.angularVelocity.set((Math.random() - 0.5) * 14, (Math.random() - 0.5) * 14, (Math.random() - 0.5) * 14);
      this.world.addBody(body);
      this.debris.push({ body, ttl: 2.6, maxTtl: 2.6 });
    }
  }

  public applyRadialImpulse(cx: number, cy: number, cz: number, radius: number, force: number) {
    const bodies: CANNON.Body[] = [
      ...this.crates.map((c) => c.body),
      ...this.barrels.map((b) => b.body),
      ...this.debris.map((d) => d.body),
    ];
    for (const body of bodies) {
      const dx = body.position.x - cx;
      const dy = body.position.y - cy + 0.4;
      const dz = body.position.z - cz;
      const dist = Math.hypot(dx, dy, dz);
      if (dist > radius || dist < 0.01) continue;
      const falloff = 1 - dist / radius;
      const mag = force * falloff;
      body.wakeUp();
      body.applyImpulse(new CANNON.Vec3((dx / dist) * mag, Math.max(4, (dy / dist) * mag * 0.9), (dz / dist) * mag));
    }
  }

  private pushOutOfBox(
    nx: number,
    nz: number,
    radius: number,
    box: { x: number; z: number; hw: number; hd: number },
  ): { x: number; z: number; hit: boolean } {
    const closestX = Math.max(box.x - box.hw, Math.min(box.x + box.hw, nx));
    const closestZ = Math.max(box.z - box.hd, Math.min(box.z + box.hd, nz));
    const dx = nx - closestX;
    const dz = nz - closestZ;
    const distSq = dx * dx + dz * dz;
    if (distSq < radius * radius) {
      const dist = Math.sqrt(distSq);
      if (dist > 0.0001) {
        const push = radius - dist;
        return { x: nx + (dx / dist) * push, z: nz + (dz / dist) * push, hit: true };
      }
      const penX = box.hw + radius - Math.abs(nx - box.x);
      const penZ = box.hd + radius - Math.abs(nz - box.z);
      if (penX < penZ) {
        return { x: nx + (nx >= box.x ? penX : -penX), z: nz, hit: true };
      }
      return { x: nx, z: nz + (nz >= box.z ? penZ : -penZ), hit: true };
    }
    return { x: nx, z: nz, hit: false };
  }

  public resolveActorCollision(x: number, z: number, radius: number, arenaHalf: number): { x: number; z: number } {
    let nx = Math.max(-arenaHalf + radius, Math.min(arenaHalf - radius, x));
    let nz = Math.max(-arenaHalf + radius, Math.min(arenaHalf - radius, z));

    for (const box of this.staticObstacles) {
      const res = this.pushOutOfBox(nx, nz, radius, box);
      nx = res.x;
      nz = res.z;
    }

    for (const crate of this.crates) {
      if (crate.hp <= 0) continue;
      const cx = crate.body.position.x;
      const cz = crate.body.position.z;
      const dx = nx - cx;
      const dz = nz - cz;
      const minD = radius + 0.72;
      const dSq = dx * dx + dz * dz;
      if (dSq < minD * minD && dSq > 0.0001) {
        const d = Math.sqrt(dSq);
        const push = (minD - d) * 0.65;
        nx += (dx / d) * push;
        nz += (dz / d) * push;
        crate.body.wakeUp();
        crate.body.applyImpulse(new CANNON.Vec3((-dx / d) * 3.5, 0, (-dz / d) * 3.5));
      }
    }

    for (const barrel of this.barrels) {
      if (barrel.exploded) continue;
      const bx = barrel.body.position.x;
      const bz = barrel.body.position.z;
      const dx = nx - bx;
      const dz = nz - bz;
      const minD = radius + 0.56;
      const dSq = dx * dx + dz * dz;
      if (dSq < minD * minD && dSq > 0.0001) {
        const d = Math.sqrt(dSq);
        const push = (minD - d) * 0.7;
        nx += (dx / d) * push;
        nz += (dz / d) * push;
        barrel.body.wakeUp();
        barrel.body.applyImpulse(new CANNON.Vec3((-dx / d) * 3.0, 0, (-dz / d) * 3.0));
      }
    }

    return { x: nx, z: nz };
  }

  public resolveVehicleCollision(
    x: number,
    z: number,
    radius: number,
    arenaHalf: number,
    vx: number,
    vz: number,
    isBoat = false,
  ): { x: number; z: number; hitWall: boolean } {
    let nx = Math.max(-arenaHalf + radius, Math.min(arenaHalf - radius, x));
    let nz = Math.max(-arenaHalf + radius, Math.min(arenaHalf - radius, z));
    let hitWall = nx !== x || nz !== z;

    for (const box of this.staticObstacles) {
      const res = this.pushOutOfBox(nx, nz, radius, box);
      if (res.hit) {
        nx = res.x;
        nz = res.z;
        hitWall = true;
      }
    }

    if (!isBoat) {
      for (const wz of this.waterZones) {
        const res = this.pushOutOfBox(nx, nz, radius, wz);
        if (res.hit) {
          nx = res.x;
          nz = res.z;
          hitWall = true;
        }
      }
    } else {
      // Keep boat within southern Rio/Lago waterway & shoreline
      if (nz < 40) {
        nz = 40;
        hitWall = true;
      }
    }

    const speed = Math.hypot(vx, vz);
    for (const crate of this.crates) {
      if (crate.hp <= 0) continue;
      const dx = crate.body.position.x - nx;
      const dz = crate.body.position.z - nz;
      const dist = Math.hypot(dx, dz);
      if (dist < radius + 0.75) {
        crate.body.wakeUp();
        crate.body.applyImpulse(new CANNON.Vec3(vx * 0.65, 3.2, vz * 0.65));
        if (speed > 7) {
          crate.hp = Math.min(crate.hp, 1);
        }
      }
    }

    for (const barrel of this.barrels) {
      if (barrel.exploded) continue;
      const dx = barrel.body.position.x - nx;
      const dz = barrel.body.position.z - nz;
      const dist = Math.hypot(dx, dz);
      if (dist < radius + 0.65) {
        barrel.body.wakeUp();
        barrel.body.applyImpulse(new CANNON.Vec3(vx * 0.75, 4.0, vz * 0.75));
        if (speed > 8) {
          barrel.hp = 0;
        }
      }
    }

    return { x: nx, z: nz, hitWall };
  }

  public isPointBlockedByStatic(x: number, z: number, margin = 0.2): boolean {
    for (const box of this.staticObstacles) {
      if (Math.abs(x - box.x) < box.hw + margin && Math.abs(z - box.z) < box.hd + margin) {
        return true;
      }
    }
    return false;
  }

  public isPointInWater(x: number, z: number, margin = 0.2): boolean {
    for (const wz of this.waterZones) {
      if (Math.abs(x - wz.x) < wz.hw + margin && Math.abs(z - wz.z) < wz.hd + margin) {
        return true;
      }
    }
    return false;
  }

  public step(dt: number) {
    this.world.step(1 / 60, dt, 3);
    for (let i = this.debris.length - 1; i >= 0; i--) {
      this.debris[i].ttl -= dt;
      if (this.debris[i].ttl <= 0) {
        this.world.removeBody(this.debris[i].body);
        this.debris.splice(i, 1);
      }
    }
  }

  public removeBody(body: CANNON.Body) {
    this.world.removeBody(body);
  }
}
