<template>
  <div class="verify-view">
    <div class="container-tight py-5">
      <div class="verify-card shadow-card">
        <div class="verify-card__mascot-wrap">
          <img :src="mascotImage" alt="DuoBingo" class="verify-card__mascot" />
        </div>

        <h1 class="verify-card__title">Email verification</h1>

        <!-- Loading -->
        <div v-if="loading" class="verify-card__state" role="status">
          <div class="spinner-border text-primary mb-3" aria-hidden="true"></div>
          <p class="text-muted">Verifying your email...</p>
        </div>

        <!-- Success -->
        <div v-else-if="success" class="verify-card__state">
          <div class="verify-card__icon verify-card__icon--success">
            <i class="bi bi-check-circle-fill"></i>
          </div>
          <h3 class="text-success fw-bold mb-2">Email verified!</h3>
          <p class="text-muted mb-4">{{ successMessage || 'Your account is active. You can sign in now.' }}</p>
          <router-link to="/" class="btn-duo btn-duo-primary w-100 py-3 text-decoration-none text-center">
            Go to login
          </router-link>
        </div>

        <!-- Error / Resend Form -->
        <div v-else class="verify-card__state">
          <div class="verify-card__icon verify-card__icon--error">
            <i class="bi bi-exclamation-triangle-fill"></i>
          </div>
          <h3 class="text-danger fw-bold mb-2">Verification failed</h3>
          <div class="alert-error mb-4" role="alert">
            {{ errorMessage }}
          </div>

          <div v-if="canResend" class="verify-resend">
            <h5 class="fw-bold mb-2">Need a new link?</h5>
            <p class="text-muted small mb-3">Enter your email address and we'll send a fresh verification link.</p>

            <form @submit.prevent="handleResend" class="d-flex flex-column gap-3">
              <input
                v-model="resendEmail"
                type="email"
                class="form-control form-control-lg"
                placeholder="alex.learner@duobingo.app"
                required
              />
              <button
                type="submit"
                class="btn-duo btn-duo-secondary py-3 w-100"
                :disabled="resending"
              >
                {{ resending ? 'Sending...' : 'Send new link' }}
              </button>
            </form>
            <div v-if="resendSuccessMessage" class="alert alert-success mt-3" role="alert">
              {{ resendSuccessMessage }}
            </div>
          </div>

          <div class="mt-4">
            <router-link to="/" class="text-muted text-decoration-none fw-bold">
              <i class="bi bi-arrow-left me-1"></i> Back to home
            </router-link>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue';
import { useRoute } from 'vue-router';
import axiosInstance from '@/axios';
import mascotImage from '@/assets/duo.png';

const route = useRoute();

const loading = ref(true);
const success = ref(false);
const successMessage = ref('');
const errorMessage = ref('');
const canResend = ref(true);
const resendEmail = ref('');
const resending = ref(false);
const resendSuccessMessage = ref('');

onMounted(async () => {
  const token = route.query.token;
  if (!token || typeof token !== 'string' || !token.trim()) {
    loading.value = false;
    success.value = false;
    errorMessage.value = 'This link is missing its verification token.';
    canResend.value = true;
    return;
  }

  try {
    const res = await axiosInstance.get(`/auth/verify-email?token=${encodeURIComponent(token)}`);
    success.value = true;
    successMessage.value = res?.data?.message || 'Your account is active. You can sign in now.';
  } catch (err) {
    success.value = false;
    const code = err?.response?.data?.code || err?.response?.data?.error;
    const msg = err?.response?.data?.message;
    if (code === 'VERIFICATION_TOKEN_EXPIRED') {
      errorMessage.value = 'This verification link has expired. Request a new one below.';
    } else if (code === 'INVALID_VERIFICATION_TOKEN') {
      errorMessage.value = 'This verification link is invalid or has already been used.';
    } else {
      errorMessage.value = msg || 'We couldn\'t verify your email. Please try again.';
    }
    canResend.value = true;
    if (err?.response?.data?.email) {
      resendEmail.value = err.response.data.email;
    }
  } finally {
    loading.value = false;
  }
});

async function handleResend() {
  if (!resendEmail.value.trim()) return;
  resending.value = true;
  resendSuccessMessage.value = '';
  errorMessage.value = '';

  try {
    const res = await axiosInstance.post('/auth/resend-verification', {
      email: resendEmail.value.trim(),
    });
    resendSuccessMessage.value = res?.data?.message || 'A new verification email has been sent. Check your inbox.';
  } catch (err) {
    errorMessage.value =
      err?.response?.data?.message ||
      err?.response?.data?.error ||
      'We couldn\'t verify your email. Please try again.';
  } finally {
    resending.value = false;
  }
}
</script>

<style scoped>
.verify-view {
  background-color: var(--color-bg, #f7f7f7);
  min-height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 24px 16px;
}

.verify-card {
  background-color: #ffffff;
  border-radius: 24px;
  padding: 40px 32px;
  text-align: center;
  max-width: 480px;
  width: 100%;
  margin: 0 auto;
}

.verify-card__mascot-wrap {
  margin-bottom: 24px;
}

.verify-card__mascot {
  width: 120px;
  height: auto;
  object-fit: contain;
}

.verify-card__title {
  font-size: 28px;
  font-weight: 800;
  color: var(--color-text);
  margin-bottom: 24px;
}

.verify-card__state {
  display: flex;
  flex-direction: column;
  align-items: center;
}

.verify-card__icon {
  font-size: 48px;
  margin-bottom: 16px;
  line-height: 1;
}

.verify-card__icon--success {
  color: var(--color-success, #58cc02);
}

.verify-card__icon--error {
  color: var(--color-error, #ff4b4b);
}

.alert-error {
  background-color: rgba(255, 75, 75, 0.1);
  border: 1px solid rgba(255, 75, 75, 0.2);
  border-radius: 12px;
  color: var(--color-error, #ff4b4b);
  padding: 14px 16px;
  font-size: 14px;
  font-weight: 500;
  width: 100%;
}

.verify-resend {
  width: 100%;
  margin-top: 24px;
  padding-top: 24px;
  border-top: 1px solid #eee;
  text-align: left;
}
</style>
