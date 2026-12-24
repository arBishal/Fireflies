<template>
  <Transition
    enter-active-class="transition duration-300"
    enter-from-class="opacity-0 scale-95"
    leave-active-class="transition duration-200"
    leave-to-class="opacity-0 scale-95"
  >
    <slot></slot>
  </Transition>
</template>
