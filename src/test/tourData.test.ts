import { describe, expect, it } from 'vitest';
import {
  TOUR_SCENES,
  evaluateSceneAtProgress,
  getActiveScene,
  shortestAngleDelta,
  uvToLookAngles,
  uvToWorld,
} from '../data/tourData';

describe('tourData choreography & spherical math', () => {
  it('defines 7 chronological heritage chapters spanning 0 to 1', () => {
    expect(TOUR_SCENES).toHaveLength(7);
    expect(TOUR_SCENES[0].start).toBe(0);
    expect(TOUR_SCENES[TOUR_SCENES.length - 1].end).toBe(1);
    for (let i = 1; i < TOUR_SCENES.length; i += 1) {
      expect(TOUR_SCENES[i].start).toBeGreaterThanOrEqual(TOUR_SCENES[i - 1].start);
    }
  });

  it('activates the interactive 360° Exterior chapter cleanly around progress 0.21', () => {
    const active = getActiveScene(0.21);
    expect(active.id).toBe('apollo-360');
    expect(active.is360).toBe(true);
    expect(active.panoId).toBe('exterior360');

    const evalState = evaluateSceneAtProgress(0.21);
    expect(evalState.isInteractive360).toBe(true);
    expect(evalState.activePano).toBe('exterior360');
    expect(evalState.exterior360Opacity).toBeGreaterThan(0.9);
  });

  it('blends crossfade weights smoothly across chapter boundaries and preserves Grand Staircase at 0.54', () => {
    const staircase = getActiveScene(0.54);
    expect(staircase.id).toBe('staircase-360');
    expect(staircase.panoId).toBe('staircase360');

    const evalBoundary = evaluateSceneAtProgress(0.14);
    const heroLayer = evalBoundary.photos.find((p) => p.id === 'heroExterior');
    expect(heroLayer?.opacity).toBeGreaterThan(0);
    expect(evalBoundary.exterior360Opacity).toBeGreaterThan(0);
  });

  it('computes shortest wrapped yaw delta across the ±PI seam', () => {
    const delta = shortestAngleDelta(Math.PI - 0.1, -Math.PI + 0.1);
    expect(delta).toBeCloseTo(0.2, 5);

    const revDelta = shortestAngleDelta(-Math.PI + 0.1, Math.PI - 0.1);
    expect(revDelta).toBeCloseTo(-0.2, 5);
  });

  it('converts equirectangular UV coordinates onto a sphere of expected radius and invertible look angles', () => {
    const [x, y, z] = uvToWorld(0.5, 0.5, 500);
    expect(Math.hypot(x, y, z)).toBeCloseTo(500, 3);
    expect(y).toBeCloseTo(0, 3);

    const angles = uvToLookAngles(0.5, 0.5);
    expect(angles.pitch).toBeCloseTo(0, 5);
    expect(Number.isFinite(angles.yaw)).toBe(true);
  });
});
