/**
 * Global motion toggle and inventory of animation categories across InsureAI.
 * Set `ENABLE_ANIMATIONS` to `false` to disable all JS (Framer Motion) and CSS keyframe animations
 * while keeping full functionality and layout intact.
 */
export const ENABLE_ANIMATIONS = true;

export const MOTION_FEATURES = {
  pageTransitions: 'Route fade + 12px slide transitions via AnimatePresence',
  sidebarLayoutIndicator: 'Sidebar staggered entrance, icon hover nudge, and gliding layoutId active pill',
  navbarReactive: 'Scroll-reactive top bar border, expanding search focus, theme icon morph, avatar shimmer',
  commandPaletteSpring: 'Command palette backdrop blur and spring scale+fade modal',
  dashboardAurora: 'Hero card ambient GPU aurora mesh blobs and staggered greeting',
  dashboardKpiSpotlight: 'KPI staggered fadeUp, 1.2s Indian currency CountUp, hover lift and cursor spotlight',
  dashboardDonutChart: '1.2s animated donut arc draw, center/legend count-up, and segment hover tooltip',
  dashboardInstallmentAction: 'Scheduled installment pulse, countdown urgency chip, shine-sweep button, checkmark & confetti',
  dashboardPolicyTable: 'Row stagger entrance, sliding left highlight bar, pulsing active indicator',
  globalUiPrimitives: 'Button lift/tap, glass card glow, input focus/error shake, modal/toast/tab/tooltip motion',
  skeletonAndEmptyStates: 'Layout-matched shimmer skeletons, gentle-float SVG illustrations, shake error cards, top loading bar',
  pageSpecificMotion: '3D tilt cards (Products), typing/streaming (AI Advisor), scroll timeline (Payments), steppers/dropzone (Claims & Login)',
} as const;

export type MotionFeatureKey = keyof typeof MOTION_FEATURES;
