<template>
  <div class="verify-view">
    <div class="container-tight py-5">
      <div class="verify-card shadow-card">
        <div class="verify-card__mascot-wrap">
          <img :src="mascotImage" alt="DuoBingo" class="verify-card__mascot" />
        </div>

        <h1 class="verify-card__title">{{ t('verify_title') }}</h1>

        <!-- Loading -->
        <div v-if="loading" class="verify-card__state" role="status">
          <div class="spinner-border text-primary mb-3" aria-hidden="true"></div>
          <p class="text-muted">{{ t('verify_checking') }}</p>
        </div>

        <!-- Success -->
        <div v-else-if="success" class="verify-card__state">
          <div class="verify-card__icon verify-card__icon--success">
            <i class="bi bi-check-circle-fill"></i>
          </div>
          <h3 class="text-success fw-bold mb-2">{{ t('verify_success_title') }}</h3>
          <p class="text-muted mb-4">{{ successMessage || t('verify_success_message') }}</p>
          <router-link to="/" class="btn-duo btn-duo-primary w-100 py-3 text-decoration-none text-center">
            {{ t('verify_go_to_login') }}
          </router-link>
        </div>

        <!-- Error / Resend Form -->
        <div v-else class="verify-card__state">
          <div class="verify-card__icon verify-card__icon--error">
            <i class="bi bi-exclamation-triangle-fill"></i>
          </div>
          <h3 class="text-danger fw-bold mb-2">{{ t('verify_error_title') }}</h3>
          <div class="alert-error mb-4" role="alert">
            {{ errorMessage }}
          </div>

          <div v-if="canResend" class="verify-resend">
            <h5 class="fw-bold mb-2">{{ t('verify_resend_title') }}</h5>
            <p class="text-muted small mb-3">{{ t('verify_resend_hint') }}</p>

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
                {{ resending ? t('verify_resend_sending') : t('verify_resend_action') }}
              </button>
            </form>
            <div v-if="resendSuccessMessage" class="alert alert-success mt-3" role="alert">
              {{ resendSuccessMessage }}
            </div>
          </div>

          <div class="mt-4">
            <router-link to="/" class="text-muted text-decoration-none fw-bold">
              <i class="bi bi-arrow-left me-1"></i> {{ t('verify_back_home') }}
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
import { useI18n } from 'vue-i18n';
import axiosInstance from '@/axios';
import mascotImage from '@/assets/duo.png';

const route = useRoute();
const { t } = useI18n();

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
    errorMessage.value = t('verify_missing_token');
    canResend.value = true;
    return;
  }

  try {
    const res = await axiosInstance.get(`/auth/verify-email?token=${encodeURIComponent(token)}`);
    success.value = true;
    successMessage.value = res?.data?.message || t('verify_success_message');
  } catch (err) {
    success.value = false;
    const code = err?.response?.data?.code || err?.response?.data?.error;
    const msg = err?.response?.data?.message;
    if (code === 'VERIFICATION_TOKEN_EXPIRED') {
      errorMessage.value = t('verify_expired_token');
    } else if (code === 'INVALID_VERIFICATION_TOKEN') {
      errorMessage.value = t('verify_invalid_token');
    } else {
      errorMessage.value = msg || t('verify_generic_error');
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
    resendSuccessMessage.value = res?.data?.message || t('verify_resend_success');
  } catch (err) {
    errorMessage.value =
      err?.response?.data?.message ||
      err?.response?.data?.error ||
      t('verify_generic_error');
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
