<template>
  <form class="login-form" @submit.prevent="handleSubmit">
    <!-- Google Sign-In (both Sign In and Sign Up views) -->
    <div class="login-form__google-wrapper">
      <button
        type="button"
        class="login-form__google-btn"
        :disabled="loading || !googleClientId"
        @click="handleGoogleSignIn"
        aria-label="Continue with Google"
      >
        <i class="bi bi-google login-form__google-icon"></i>
        <span class="login-form__google-label">Continue with Google</span>
      </button>
      <span v-if="!googleClientId" class="login-form__google-missing">
        Google Sign-In not configured
      </span>
    </div>

    <!-- Divider -->
    <div v-if="googleClientId" class="login-form__divider">
      <span class="login-form__divider-line"></span>
      <span class="login-form__divider-text">or use work email</span>
      <span class="login-form__divider-line"></span>
    </div>

    <!-- Email -->
    <div class="login-form__field">
      <label for="login-email" class="login-form__label">
        Email
      </label>
      <div class="login-form__input-wrap">
        <i class="bi bi-envelope login-form__icon"></i>
        <input
          id="login-email"
          v-model="email"
          type="email"
          class="login-form__input"
          :placeholder="signupPlaceholder"
          autocomplete="email"
          required
          @input="clearSignupPrecheck"
        />
      </div>
      <div v-if="signupPrecheck" class="login-form__signup-hint">
        {{ signupPrecheck }}
      </div>
    </div>

    <!-- Password -->
    <div class="login-form__field">
      <div class="login-form__label-row">
        <label for="login-password" class="login-form__label">
          Password
        </label>

      </div>
      <div class="login-form__input-wrap">
        <i class="bi bi-lock login-form__icon"></i>
        <input
          id="login-password"
          v-model="password"
          :type="showPassword ? 'text' : 'password'"
          class="login-form__input"
          placeholder="DuoBingoSecret2025"
          autocomplete="current-password"
          required
        />
        <button
          type="button"
          class="login-form__toggle-password"
          :aria-label="showPassword ? 'Hide password' : 'Show password'"
          @click="showPassword = !showPassword"
        >
          <i :class="['bi', showPassword ? 'bi-eye-slash' : 'bi-eye']"></i>
        </button>
      </div>
    </div>

    <!-- Status -->
    <div v-if="statusMessage" class="login-form__status" role="status">
      {{ statusMessage }}
    </div>

    <!-- Error -->
    <div v-if="error" class="login-form__error" role="alert">
      {{ error }}
    </div>

    <!-- Resend Verification -->
    <TactileButton
      v-if="showResend"
      type="button"
      variant="secondary"
      size="md"
      block
      :disabled="resending || !email.trim()"
      @click="handleResend"
    >
      {{ resending ? 'Sending...' : 'Resend verification email' }}
    </TactileButton>

    <!-- Submit -->
    <TactileButton
      type="submit"
      variant="primary"
      size="lg"
      block
      :disabled="loading"
    >
      {{ loading
          ? (isLoginMode ? 'Logging in...' : 'Creating account...')
          : (isLoginMode ? 'Login' : 'Create Account') }}
    </TactileButton>

    <!-- Secondary -->
    <TactileButton
      type="button"
      variant="ghost"
      size="lg"
      block
      @click="$emit('toggle-mode')"
    >
      {{ isLoginMode ? 'I don\'t have an account' : 'I already have an account' }}
    </TactileButton>

  </form>
</template>

<script setup>
import { ref, computed, onMounted, onBeforeUnmount } from 'vue';
import TactileButton from '@/components/ui/TactileButton.vue';

const props = defineProps({
  loading: { type: Boolean, default: false },
  error: { type: String, default: '' },
  statusMessage: { type: String, default: '' },
  showResend: { type: Boolean, default: false },
  resending: { type: Boolean, default: false },
  initialEmail: { type: String, default: '' },
  isLoginMode: { type: Boolean, default: true },
});

const emit = defineEmits(['submit', 'toggle-mode', 'resend-verification', 'google-signin']);

const email = ref(props.initialEmail);
const password = ref('');
const showPassword = ref(false);
const googleClientId = ref(import.meta.env.VITE_GOOGLE_CLIENT_ID || '');
const googleScriptLoaded = ref(false);
const gisInitialized = ref(false);
const signupPrecheck = ref('');

const signupPlaceholder = computed(() =>
  props.isLoginMode ? 'you@example.com' : 'you@company.com'
);

const disposableDomains = new Set([
  'mailinator.com', 'tempmail.com', '10minutemail.com', 'guerrillamail.com',
  'yopmail.com', 'trashmail.com', 'sharklasers.com', 'maildrop.cc',
  'getnada.com', 'temp-mail.org', 'mohmal.com', 'dispostable.com',
  'fakeinbox.com', 'throwawaymail.com',
]);

const freeWebmailDomains = new Set([
  'gmail.com', 'googlemail.com', 'yahoo.com', 'ymail.com', 'hotmail.com',
  'outlook.com', 'live.com', 'msn.com', 'icloud.com', 'me.com', 'aol.com',
  'proton.me', 'protonmail.com', 'zoho.com', 'gmx.com', 'mail.com', 'yandex.com',
]);

function getDomain(emailValue) {
  const at = String(emailValue || '').lastIndexOf('@');
  if (at === -1 || at === 0 || at === String(emailValue).length - 1) return '';
  return String(emailValue).slice(at + 1).toLowerCase();
}

function clearSignupPrecheck() {
  signupPrecheck.value = '';
}

function runSignupPrecheck(emailValue) {
  if (!emailValue) {
    signupPrecheck.value = '';
    return;
  }
  const domain = getDomain(emailValue);
  if (!domain) {
    signupPrecheck.value = '';
    return;
  }
  if (disposableDomains.has(domain)) {
    signupPrecheck.value = 'Temporary or disposable email addresses are not allowed.';
    return;
  }
  if (domain === 'gmail.com' || domain === 'googlemail.com') {
    signupPrecheck.value = "Use 'Continue with Google' above instead of a password form.";
    return;
  }
  if (freeWebmailDomains.has(domain)) {
    signupPrecheck.value =
      'Email/password registration is reserved for corporate or institutional domains. Use Google instead.';
    return;
  }
  signupPrecheck.value = '';
}

function handleSubmit() {
  if (!props.isLoginMode) {
    runSignupPrecheck(email.value);
    if (signupPrecheck.value) return;
  }
  emit('submit', { email: email.value, password: password.value });
}

function handleResend() {
  emit('resend-verification', email.value);
}

/**
 * Launch Google Identity Services (GIS) one-tap / popup sign-in.
 * On success, emit the credential so the parent can POST /api/auth/google.
 */
async function handleGoogleSignIn() {
  if (props.loading) return;
  if (!googleClientId.value) return;

  await loadGoogleIdentityServices();

  if (!window.google || !window.google.accounts) {
    emit('google-signin', { error: 'Google Identity Services failed to load.' });
    return;
  }

  // Initialize GIS with the client ID — required before prompt()/retrieve()
  // will work. Guard so it only runs once per page load.
  if (!gisInitialized.value) {
    try {
      window.google.accounts.id.initialize({
        clientId: googleClientId.value.trim(),
        callback: (response) => {
          if (response?.credential) {
            onGoogleCredential(response.credential);
          }
        },
      });
      gisInitialized.value = true;
    } catch {
      emit('google-signin', { error: 'Google Identity Services initialization failed.' });
      return;
    }
  }

  return new Promise((resolve) => {
    window.google.accounts.id.prompt((notification) => {
      if (notification.isNotDisplayed() || notification.isSkippedMoment()) {
        resolve();
        return;
      }
      if (notification.isMissingNativeClient()) {
        resolve();
        return;
      }
      resolve();
    });

    // Also attempt to retrieve a credential immediately if one is already in session.
    window.google.accounts.id.retrieve(() => {
      resolve();
    });
  });
}

/**
 * Handle a Google credential returned from GIS (callback-based flow).
 * Called by the parent via the googleCredential ref / event.
 */
function onGoogleCredential(credential) {
  emit('google-signin', { credential });
}

/**
 * Dynamically load the Google Identity Services client script.
 */
async function loadGoogleIdentityServices() {
  if (googleScriptLoaded.value) return;
  if (window.google && window.google.accounts) {
    googleScriptLoaded.value = true;
    return;
  }

  return new Promise((resolve, reject) => {
    const existing = document.querySelector('script[src*="accounts.google.com/gsi/client"]');
    if (existing) {
      existing.onload = () => { googleScriptLoaded.value = true; resolve(); };
      existing.onerror = reject;
      return;
    }

    const script = document.createElement('script');
    script.src = 'https://accounts.google.com/gsi/client';
    script.async = true;
    script.defer = true;
    script.onload = () => { googleScriptLoaded.value = true; resolve(); };
    script.onerror = reject;
    document.head.appendChild(script);
  });
}

// Expose a callback window so the GIS callback can reach this component.
// The parent LandingNew renders a hidden div that calls this global.
window.__duobingo_onGoogleCredential = (credential) => {
  onGoogleCredential(credential);
};

onMounted(() => {
  if (!props.isLoginMode) {
    runSignupPrecheck(email.value);
  }
});

onBeforeUnmount(() => {
  delete window.__duobingo_onGoogleCredential;
});
</script>

<style scoped>
/* =============================
 * Form shell
 * ============================= */
.login-form {
  display: flex;
  flex-direction: column;
  gap: var(--space-5, 20px);
  width: 100%;
  padding: var(--space-4, 16px) 0;
}

.login-form__field {
  display: flex;
  flex-direction: column;
  gap: var(--space-3, 12px);
}

.login-form__label-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

/* =============================
 * Labels
 * ============================= */
.login-form__label {
  font-size: var(--font-size-base, 16px);
  font-weight: var(--font-weight-black, 800);
  color: var(--color-text);
  letter-spacing: 0.3px;
  margin-bottom: var(--space-1, 4px);
}

/* =============================
 * Google Sign-In button
 * ============================= */
.login-form__google-wrapper {
  width: 100;
  display: flex;
  flex-direction: column;
  gap: var(--space-3, 12px);
}

.login-form__google-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: var(--space-3, 12px);
  width: 100%;
  padding: var(--space-4, 16px);
  background-color: #ffffff;
  border: 1px solid var(--color-border, #ddd);
  border-radius: var(--radius-md, 12px);
  font-family: var(--font-family);
  font-size: var(--font-size-base, 16px);
  font-weight: var(--font-weight-black, 800);
  color: var(--color-text);
  cursor: pointer;
  transition: background-color var(--transition-fast, 0.1s ease), border-color var(--transition-fast, 0.1s ease);
}

.login-form__google-btn:hover:not(:disabled) {
  background-color: #f5f5f5;
  border-color: var(--color-secondary, #1CB0F6);
}

.login-form__google-btn:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.login-form__google-icon {
  font-size: var(--font-size-lg, 18px);
}

.login-form__google-label {
  letter-spacing: 0.3px;
}

.login-form__google-missing {
  font-size: var(--font-size-sm, 14px);
  color: var(--color-error);
  text-align: center;
}

/* =============================
 * Divider — "or use work email"
 * ============================= */
.login-form__divider {
  display: flex;
  align-items: center;
  text-align: center;
  gap: var(--space-3, 12px);
  width: 100%;
  margin: var(--space-2, 8px) 0;
}

.login-form__divider-line {
  flex: 1;
  height: 1px;
  background-color: var(--color-border-light, #e5e5e5);
}

.login-form__divider-text {
  font-size: var(--font-size-xs, 12px);
  font-weight: var(--font-weight-black, 800);
  color: var(--color-text-secondary, #777);
  text-transform: uppercase;
  letter-spacing: 0.6px;
  white-space: nowrap;
}

/* =============================
 * Signup hint (client-side precheck)
 * ============================= */
.login-form__signup-hint {
  font-size: var(--font-size-sm, 14px);
  color: var(--color-error);
  margin: 0;
  overflow-wrap: break-word;
}

.login-form__forgot {
  font-size: var(--font-size-sm, 14px);
  font-weight: var(--font-weight-bold, 700);
  color: var(--color-secondary);
  text-decoration: none;
}

.login-form__forgot:hover {
  text-decoration: underline;
}

/* =============================
 * Input wrapper
 * ============================= */
.login-form__input-wrap {
  position: relative;
  display: flex;
  align-items: center;
  background-color: var(--color-bg-input, #F7F7F7);
  border: 2px solid transparent;
  border-radius: var(--radius-md, 12px);
  transition: all var(--transition-fast, 0.1s ease);
}

.login-form__input-wrap:focus-within {
  background-color: #ffffff;
  border-color: var(--color-secondary, #1CB0F6);
  box-shadow: 0 0 0 4px rgba(28, 176, 246, 0.1);
}

.login-form__icon {
  padding: 0 var(--space-3, 12px) 0 var(--space-4, 16px);
  font-size: var(--font-size-lg, 18px);
  color: var(--color-text-muted, #AFAFAF);
  flex-shrink: 0;
}

.login-form__input {
  flex: 1;
  padding: var(--space-5, 20px) var(--space-3, 12px) var(--space-5, 20px) 0;
  border: none;
  background: transparent;
  font-family: var(--font-family);
  font-size: var(--font-size-base, 16px);
  font-weight: var(--font-weight-medium, 500);
  color: var(--color-text);
  outline: none;
  min-width: 0;
}

.login-form__input::placeholder {
  color: var(--color-text-muted, #AFAFAF);
  font-weight: var(--font-weight-regular, 400);
}

.login-form__toggle-password {
  padding: 0 var(--space-4, 16px) 0 var(--space-2, 8px);
  background: transparent;
  border: none;
  color: var(--color-text-muted, #AFAFAF);
  cursor: pointer;
  font-size: var(--font-size-lg, 18px);
  display: flex;
  align-items: center;
}

.login-form__toggle-password:hover {
  color: var(--color-text);
}

/* =============================
 * Status & Error
 * ============================= */
.login-form__status {
  padding: var(--space-3, 12px) var(--space-4, 16px);
  background-color: rgba(88, 204, 2, 0.12);
  border: 1px solid rgba(88, 204, 2, 0.3);
  border-radius: var(--radius-md, 12px);
  color: var(--color-primary-dark, #46a302);
  font-size: var(--font-size-sm, 14px);
  font-weight: var(--font-weight-semibold, 600);
  overflow-wrap: break-word;
}

.login-form__error {
  padding: var(--space-3, 12px) var(--space-4, 16px);
  background-color: rgba(255, 75, 75, 0.1);
  border: 1px solid rgba(255, 75, 75, 0.2);
  border-radius: var(--radius-md, 12px);
  color: var(--color-error);
  font-size: var(--font-size-sm, 14px);
  font-weight: var(--font-weight-medium, 500);
  overflow-wrap: break-word;
}

/* =============================
 * Mobile (≤ 480px) — compact typography
 * ============================= */
@media (max-width: 480px) {
  .login-form {
    gap: var(--space-4, 16px);
    padding: var(--space-3, 12px) 0;
  }

  .login-form__field {
    gap: var(--space-2, 8px);
  }

  .login-form__label {
    font-size: 13px;
    letter-spacing: 0.2px;
  }

  .login-form__input-wrap {
    border-radius: var(--radius-md, 10px);
  }

  .login-form__icon {
    font-size: 15px;
    padding: 0 10px 0 14px;
  }

  .login-form__input {
    padding: 14px 10px 14px 0;
    font-size: 14px;
  }

  .login-form__toggle-password {
    font-size: 15px;
    padding: 0 12px 0 6px;
  }

  .login-form__error {
    font-size: 12px;
    padding: 10px 12px;
  }

  .login-form__google-btn {
    padding: 12px 16px;
    font-size: 14px;
    min-height: 44px;
  }

  .login-form__divider {
    margin: var(--space-2, 8px) 0;
  }

  :deep(.tactile-button) {
    font-size: 12px;
    padding: 12px 16px;
    letter-spacing: 0.4px;
    min-height: 44px;
  }
}
</style>
