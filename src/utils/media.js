const matches = (query) => window.matchMedia(query).matches

export const prefersReducedMotion = matches('(prefers-reduced-motion: reduce)')

export const isTouch = matches('(pointer: coarse)')

// Touch screens keep :hover on the last thing tapped, so only trust it with a mouse
export const canHover = matches('(hover: hover)')
