"use client";

import { useEffect, useRef } from "react";

const models = {
  hero: () => import("./scenes/hero").then((module) => module.createHero),
  creation: () => import("./scenes/creation").then((module) => module.createCreation),
  workflow: () => import("./scenes/workflow").then((module) => module.createWorkflow),
  community: () => import("./scenes/community").then((module) => module.createCommunity),
  shop: () => import("./scenes/shop").then((module) => module.createShop),
  setup: () => import("./scenes/setup").then((module) => module.createSetup),
  gateway: () => import("./scenes/infrastructure").then((module) => module.createGateway),
  deploy: () => import("./scenes/infrastructure").then((module) => module.createDeploy),
  operator: () => import("./scenes/operations").then((module) => module.createOperator),
  guardian: () => import("./scenes/operations").then((module) => module.createGuardian),
};

export function ScrollScene({ kind, hint }: { kind: keyof typeof models; hint?: string }) {
  const frame = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const host = frame.current;
    if (!host) return;
    let active = true;
    let release: (() => void) | undefined;

    async function load(element: HTMLDivElement) {
      try {
        const [{ mountScene }, createModel] = await Promise.all([
          import("./scenes/renderer"),
          models[kind](),
        ]);
        if (active) release = mountScene(element, createModel);
      } catch (error) {
        // The server-rendered illustration also covers a failed chunk or GPU allocation.
        if (process.env.NODE_ENV === "development") console.warn("NexPress 3D scene", error);
      }
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          observer.disconnect();
          void load(host);
        }
      },
      { rootMargin: "200px" },
    );
    observer.observe(host);
    return () => {
      active = false;
      observer.disconnect();
      release?.();
    };
  }, [kind]);

  return (
    <div className={`scroll-scene ${kind}-art`} aria-hidden="true" ref={frame}>
      <div className="scene-placeholder">
        <i />
        <i />
        <i />
      </div>
      {hint && <span className="scene-hint">{hint}</span>}
    </div>
  );
}
