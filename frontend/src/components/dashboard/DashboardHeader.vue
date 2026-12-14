<template>
  <header class="dashboard-header">
    <div class="dashboard-header__inner">
      <!-- Logo -->
      <router-link to="/lessons" class="dashboard-header__logo">
        <img src="@/assets/duobingo.png" alt="DuoBingo" />
      </router-link>

      <!-- Nav -->
      <nav class="dashboard-header__nav">
        <a
          v-for="item in navItems"
          :key="item.id"
          :href="item.href"
          class="dashboard-header__nav-link"
          :class="{ 'is-active': item.active }"
          @click.prevent
        >
          {{ item.label }}
        </a>
      </nav>

      <!-- Right: Stats + Profile -->
      <div class="dashboard-header__right">
        <!-- Streak -->
        <div class="dashboard-header__stat">
          <span class="dashboard-header__stat-icon">🔥</span>
          <span class="dashboard-header__stat-value">{{ streak }}</span>
        </div>

        <!-- Gems -->
        <div class="dashboard-header__stat">
          <span class="dashboard-header__stat-icon">💎</span>
          <span class="dashboard-header__stat-value">{{ gems }}</span>
        </div>

        <!-- Hearts -->
        <div class="dashboard-header__stat">
          <span class="dashboard-header__stat-icon">❤️</span>
          <span class="dashboard-header__stat-value">{{ hearts }}</span>
        </div>

        <!-- Profile Dropdown -->
        <div class="dashboard-header__profile-wrapper" ref="profileWrapper">
          <button
            class="dashboard-header__profile"
            @click.stop="toggleProfileMenu"
            aria-label="Profile menu"
            :aria-expanded="isProfileMenuOpen"
          >
            <span class="dashboard-header__profile-initial">
              {{ userInitial }}
            </span>
          </button>

          <transition name="dropdown-fade">
            <div v-if="isProfileMenuOpen" class="profile-dropdown">
              <div class="profile-dropdown__header">
                <div class="profile-dropdown__avatar">
                  {{ userInitial }}
                </div>
                <div class="profile-dropdown__info">
                  <div class="profile-dropdown__name">{{ userName }}</div>
                  <div class="profile-dropdown__email">{{ userEmail }}</div>
                </div>
              </div>

              <div class="profile-dropdown__divider"></div>

              <button
                v-for="item in menuItems"
                :key="item.id"
                class="profile-dropdown__item"
                :class="{ 'profile-dropdown__item--danger': item.danger }"
                @click="handleMenuAction(item.id)"
              >
                <span class="profile-dropdown__item-icon">{{ item.icon }}</span>
                <span class="profile-dropdown__item-label">{{ item.label }}</span>
              </button>
            </div>
          </transition>
        </div>
      </div>
    </div>
  </header>
</template>

<script setup>
import { computed, ref, onMounted, onBeforeUnmount } from 'vue';

const props = defineProps({
  streak: { type: Number, default: 7 },
  gems: { type: Number, default: 120 },
  hearts: { type: Number, default: 5 },
  userName: { type: String, default: 'Alex' },
  userEmail: { type: String, default: 'alex@duobingo.app' },
  activeNav: { type: String, default: 'learn' },
  authProvider: { type: String, default: 'local' },
});

const emit = defineEmits(['profile', 'settings', 'change-password', 'logout', 'link-google', 'set-password']);

const isProfileMenuOpen = ref(false);
const profileWrapper = ref(null);

const navItems = computed(() => [
  { id: 'learn', label: 'Learn', href: '#', active: props.activeNav === 'learn' },
  { id: 'bingo-arena', label: 'Bingo Arena', href: '#' },
  { id: 'leaderboards', label: 'Leaderboards', href: '#' },
  { id: 'quests', label: 'Quests', href: '#' },
  { id: 'shop', label: 'Shop', href: '#' },
]);

const menuItems = [
  { id: 'profile', icon: '👤', label: 'Profile' },
  { id: 'settings', icon: '⚙️', label: 'Settings' },
  { id: 'change-password', icon: '🔒', label: 'Change Password' },
  ...accountLinkMenuItem(),
  { id: 'logout', icon: '🚪', label: 'Log Out', danger: true },
];

function accountLinkMenuItem() {
  if (props.authProvider === 'google') {
    return [{ id: 'set-password', icon: '🔑', label: 'Set Password' }];
  }
  if (props.authProvider === 'local') {
    return [{ id: 'link-google', icon: '🔗', label: 'Link Google Account' }];
  }
  return [];
}

const userInitial = computed(() => props.userName.charAt(0).toUpperCase());

function toggleProfileMenu() {
  isProfileMenuOpen.value = !isProfileMenuOpen.value;
}

function closeProfileMenu() {
  isProfileMenuOpen.value = false;
}

function handleMenuAction(actionId) {
  closeProfileMenu();
  emit(actionId);
}

function handleClickOutside(event) {
  if (profileWrapper.value && !profileWrapper.value.contains(event.target)) {
    closeProfileMenu();
  }
}

function handleEsc(event) {
  if (event.key === 'Escape') {
    closeProfileMenu();
  }
}

onMounted(() => {
  document.addEventListener('click', handleClickOutside);
  document.addEventListener('keydown', handleEsc);
});

onBeforeUnmount(() => {
  document.removeEventListener('click', handleClickOutside);
  document.removeEventListener('keydown', handleEsc);
});
</script>

<style scoped>
/* =============================
   Header shell — sticky, NO overflow clipping
   ============================= */
.dashboard-header {
  background-color: #ffffff;
  border-bottom: 1px solid var(--color-border-light);
  position: sticky;
  top: 0;
  z-index: 1000;
  width: 100%;
  max-width: 100%;
  /* ⚠️ NO `overflow: hidden` here — it would clip the profile dropdown */
}

.dashboard-header__inner {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: clamp(8px, 1.5vw, 16px);
  padding: clamp(8px, 1.4vw, 12px) clamp(10px, 2vw, 16px);
  max-width: var(--container-max, 1200px);
  margin: 0 auto;
  width: 100%;
  min-width: 0;
  position: relative;                /* anchor for absolute children */
  overflow: visible;                 /* ensure dropdown escapes */
}

/* =============================
   Logo
   ============================= */
.dashboard-header__logo {
  flex-shrink: 0;
  display: inline-flex;
  align-items: center;
  border-radius: var(--radius-sm, 8px);
}

.dashboard-header__logo img {
  height: clamp(28px, 3.2vw, 40px);
  width: auto;
  display: block;
}

.dashboard-header__logo:focus-visible {
  outline: 3px solid var(--color-primary);
  outline-offset: 3px;
}

/* =============================
   Nav
   ============================= */
.dashboard-header__nav {
  display: flex;
  align-items: center;
  gap: var(--space-1, 4px);
  flex: 1;
  min-width: 0;                      /* allow shrinking so scroll works */
  justify-content: center;
  overflow-x: auto;
  scrollbar-width: none;
  -ms-overflow-style: none;
  padding: 2px 0;
}

.dashboard-header__nav::-webkit-scrollbar {
  display: none;
}

.dashboard-header__nav-link {
  padding: clamp(5px, 0.8vw, 8px) clamp(7px, 1.2vw, 12px);
  border-radius: var(--radius-md, 12px);
  font-family: var(--font-family);
  font-size: var(--font-size-fluid-xs, 12px);
  font-weight: var(--font-weight-black, 800);
  color: var(--color-text);
  text-decoration: none;
  text-transform: uppercase;
  letter-spacing: clamp(0.3px, 0.05vw, 0.6px);
  transition: background-color var(--transition-fast, 0.1s ease);
  white-space: nowrap;
  flex-shrink: 0;
}

.dashboard-header__nav-link:hover {
  background-color: rgba(88, 204, 2, 0.1);
}

.dashboard-header__nav-link.is-active {
  background-color: var(--color-primary);
  color: #ffffff;
}

.dashboard-header__nav-link:focus-visible,
.dashboard-header__profile:focus-visible,
.profile-dropdown__item:focus-visible {
  outline: 3px solid var(--color-primary);
  outline-offset: 2px;
  box-shadow: var(--shadow-focus, 0 0 0 0.25rem rgba(88, 204, 2, 0.25));
}

/* =============================
   Right side (stats + profile)
   ============================= */
.dashboard-header__right {
  display: flex;
  align-items: center;
  gap: clamp(3px, 0.8vw, 8px);
  flex-shrink: 0;
  min-width: 0;
}

.dashboard-header__stat {
  display: inline-flex;
  align-items: center;
  gap: clamp(1px, 0.3vw, 2px);
  padding: 2px clamp(2px, 0.5vw, 5px);
  border-radius: var(--radius-sm, 8px);
  font-family: var(--font-family);
  font-weight: var(--font-weight-black, 800);
  font-size: var(--font-size-fluid-sm, 14px);
  color: var(--color-text);
  white-space: nowrap;
  min-width: 0;
  max-width: 100%;
  overflow: hidden;
  text-overflow: ellipsis;
}

.dashboard-header__stat-icon {
  font-size: var(--font-size-fluid-base, 16px);
  line-height: 1;
  flex-shrink: 0;
}

.dashboard-header__stat-value {
  font-variant-numeric: tabular-nums;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
}

/* =============================
   Profile button + dropdown anchor
   ============================= */
.dashboard-header__profile-wrapper {
  position: relative;
  flex-shrink: 0;
  z-index: 10;                       /* above adjacent stats */
}

.dashboard-header__profile {
  width: clamp(32px, 3.5vw, 40px);
  height: clamp(32px, 3.5vw, 40px);
  flex-shrink: 0;
  border-radius: 50%;
  background-color: var(--color-primary);
  color: #ffffff;
  border: none;
  cursor: pointer;
  font-family: var(--font-family);
  font-size: var(--font-size-fluid-base, 16px);
  font-weight: var(--font-weight-black, 800);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  transition: transform var(--transition-fast, 0.1s ease);
  padding: 0;
}

.dashboard-header__profile:hover {
  transform: scale(1.05);
}

/* =============================
   Profile dropdown
   ============================= */
.profile-dropdown {
  position: absolute;
  top: calc(100% + 8px);
  right: 0;
  min-width: 240px;
  max-width: calc(100vw - 24px);
  background-color: #ffffff;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md, 12px);
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.12);
  overflow: hidden;                  /* keeps rounded corners */
  z-index: 1001;
}

.profile-dropdown__header {
  display: flex;
  align-items: center;
  gap: var(--space-3, 12px);
  padding: var(--space-4, 16px);
}

.profile-dropdown__avatar {
  width: 40px;
  height: 40px;
  border-radius: 50%;
  background-color: var(--color-primary);
  color: #ffffff;
  font-family: var(--font-family);
  font-weight: var(--font-weight-black, 800);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.profile-dropdown__info {
  min-width: 0;
  flex: 1;
}

.profile-dropdown__name {
  font-family: var(--font-family);
  font-size: var(--font-size-sm, 14px);
  font-weight: var(--font-weight-black, 800);
  color: var(--color-text);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.profile-dropdown__email {
  font-family: var(--font-family);
  font-size: var(--font-size-xs, 12px);
  color: var(--color-text-secondary);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.profile-dropdown__divider {
  height: 1px;
  background-color: var(--color-border-light);
}

.profile-dropdown__item {
  display: flex;
  align-items: center;
  gap: var(--space-3, 12px);
  width: 100%;
  padding: var(--space-3, 12px) var(--space-4, 16px);
  background: transparent;
  border: none;
  cursor: pointer;
  font-family: var(--font-family);
  font-size: var(--font-size-sm, 14px);
  font-weight: var(--font-weight-semibold, 600);
  color: var(--color-text);
  text-align: left;
  transition: background-color var(--transition-fast, 0.1s ease);
}

.profile-dropdown__item:hover {
  background-color: rgba(88, 204, 2, 0.08);
}

.profile-dropdown__item--danger {
  color: var(--color-error);
}

.profile-dropdown__item--danger:hover {
  background-color: rgba(255, 75, 75, 0.08);
}

.profile-dropdown__item-icon {
  font-size: var(--font-size-base, 16px);
  line-height: 1;
  flex-shrink: 0;
}

.profile-dropdown__item-label {
  flex: 1;
}

.dropdown-fade-enter-active,
.dropdown-fade-leave-active {
  transition: opacity 0.15s ease, transform 0.15s ease;
}

.dropdown-fade-enter-from,
.dropdown-fade-leave-to {
  opacity: 0;
  transform: translateY(-8px);
}

/* =============================
   Mobile (≤ 640px)
   ============================= */
@media (max-width: 640px) {
  .dashboard-header__inner {
    gap: var(--space-fluid-2, 8px);
    padding: var(--space-fluid-2, 8px) var(--space-fluid-3, 12px);
  }

  .dashboard-header__logo img {
    height: clamp(26px, 6vw, 32px);
  }

  .dashboard-header__nav {
    gap: 2px;
  }

  .dashboard-header__nav-link {
    font-size: var(--font-size-fluid-xs, 12px);
    padding: 6px 8px;
    letter-spacing: 0.3px;
  }

  .dashboard-header__stat {
    font-size: var(--font-size-fluid-xs, 12px);
  }

  .dashboard-header__stat-icon {
    font-size: var(--font-size-fluid-sm, 14px);
  }

  .dashboard-header__profile {
    width: clamp(30px, 7vw, 34px);
    height: clamp(30px, 7vw, 34px);
    font-size: var(--font-size-fluid-sm, 14px);
  }

  .profile-dropdown {
    min-width: min(200px, calc(100vw - 24px));
  }
}

/* =============================
   Small mobile (≤ 400px)
   ============================= */
@media (max-width: 400px) {
  .dashboard-header__nav-link {
    font-size: clamp(0.5625rem, 2.8vw, 0.625rem);
    padding: 5px 6px;
  }

  .dashboard-header__stat {
    font-size: clamp(0.625rem, 2.9vw, 0.6875rem);
  }

  .dashboard-header__stat-icon {
    font-size: clamp(0.75rem, 3.4vw, 0.8125rem);
  }
}

/* =============================
   Reduced motion
   ============================= */
@media (prefers-reduced-motion: reduce) {
  .dashboard-header__profile,
  .dashboard-header__nav-link,
  .profile-dropdown__item,
  .dropdown-fade-enter-active,
  .dropdown-fade-leave-active {
    transition: none;
  }

  .dashboard-header__profile:hover {
    transform: none;
  }
}
</style>