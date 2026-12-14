<template>
  <div class="landing-new">
    <!-- =============================
     * HERO + LOGIN FORM
     * ============================= -->
    <section class="hero-section">
      <div class="container-tight">
        <div class="hero-grid">
          <!-- Left: Hero (mascot + track + coach) -->
          <div class="hero-grid__hero">
            <LoginHero
              :is-login-mode="isLoginMode"
            />
          </div>

          <!-- Right: Form -->
          <div class="hero-grid__form">
            <LoginForm
              :loading="isLoading"
              :error="error"
              :status-message="statusMessage"
              :show-resend="showResendVerification"
              :resending="resendingVerification"
              :initial-email="email"
              :is-login-mode="isLoginMode"
              @submit="handleLogin"
              @toggle-mode="toggleMode"
              @resend-verification="handleResendVerification"
              @google-signin="handleGoogleSignIn"
            />
          </div>
        </div>
      </div>
    </section>

    <!-- =============================
     * STATS
     * ============================= -->
    <section class="section">
      <div class="container-tight">
        <StatsBar />
      </div>
    </section>

    <!-- =============================
     * FEATURES
     * ============================= -->
    <section class="section">
      <div class="container-tight">
        <div class="features-header">
          <span class="features-eyebrow">
            <i class="bi bi-star"></i>
            What DuoBingo actually does
          </span>
          <h2 class="features-title">
            Honest tools for learning Spanish
          </h2>
          <p class="features-subtitle">
            No gamified fluff, no fake streaks, no paywalls. Just real,
            AI-powered feedback and a guided Spanish curriculum you can
            trust.
          </p>
        </div>

        <div class="features-grid">
          <FeatureCard
            v-for="(feature, i) in features"
            :key="i"
            :icon="feature.icon"
            :color="feature.color"
            :title="feature.title"
            :description="feature.description"
          />
        </div>
      </div>
    </section>
  </div>
</template>

<script>
import { login, signUp, googleLogin, resendVerification } from '@/axios';

import LoginHero from '@/components/login/LoginHero.vue';
import LoginForm from '@/components/login/LoginForm.vue';
import StatsBar from '@/components/ui/StatsBar.vue';
import FeatureCard from '@/components/ui/FeatureCard.vue';

export default {
  name: 'LandingNew',
  components: {
    LoginHero,
    LoginForm,
    StatsBar,
    FeatureCard,
  },

  data() {
    return {
      email: '',
      isLoginMode: true,
      isLoading: false,
      error: '',
      statusMessage: '',
      showResendVerification: false,
      resendingVerification: false,
      pendingEmail: '',

      // Feature cards — real implemented capabilities only
      features: [
        {
          icon: 'cpu',
          color: 'green',
          title: 'AI-Powered Answer Evaluation',
          description:
            'Groq LLM gives structured grammar and meaning feedback beyond exact string matching, so you learn why an answer is right or wrong.',
        },
        {
          icon: 'graph-up',
          color: 'orange',
          title: 'Mistake-Aware Practice',
          description:
            'Vector similarity surfaces recurring grammar slips to tailor hints and focus your review on what actually needs work.',
        },
        {
          icon: 'book',
          color: 'blue',
          title: 'Guided Spanish Curriculum',
          description:
            'Vocabulary previews, grammar tips, and interactive exercises organized into units you can work through at your own pace.',
        },
        {
          icon: 'clipboard-check',
          color: 'purple',
          title: 'Persistent Progress Tracking',
          description:
            'XP and lesson completion are synced to your account so you can pick up right where you left off.',
        },
        {
          icon: 'clock',
          color: 'green',
          title: 'Focused Micro-Lessons',
          description:
            'Short, distraction-free sessions you can finish in minutes — on a subway ride, coffee break, or whenever you have time.',
        },
        {
          icon: 'github',
          color: 'blue',
          title: 'Free & Open Source',
          description:
            'No paywalls, no ads, no subscriptions. Built with transparent modern web architecture and available on GitHub.',
        },
      ],
    };
  },

  methods: {
    toggleMode() {
      this.isLoginMode = !this.isLoginMode;
      this.error = '';
      this.statusMessage = '';
      this.showResendVerification = false;
    },

    async handleLogin({ email, password }) {
      this.isLoading = true;
      this.error = '';
      this.statusMessage = '';
      this.showResendVerification = false;

      try {
        const fn = this.isLoginMode ? login : signUp;
        const data = await fn(email, password);

        if (data?.token) {
          localStorage.setItem('token', data.token);
          setTimeout(() => {
            this.$router.push('/lessons');
          }, 800);
          return;
        }

        if (data?.requiresEmailVerification || !this.isLoginMode) {
          this.pendingEmail = data?.email || email;
          this.statusMessage = 'Account created. Check your inbox and click the verification link before signing in.';
          this.showResendVerification = true;
          this.isLoginMode = true;
        }
      } catch (err) {
        const status = err?.response?.status;
        const code = err?.response?.data?.code || err?.response?.data?.error;

        if (status === 403 && code === 'EMAIL_NOT_VERIFIED') {
          this.error = 'Please verify your email address before signing in. Check your inbox or resend the verification email.';
          this.pendingEmail = err?.response?.data?.email || email;
          this.showResendVerification = true;
        } else if (status === 401) {
          this.error =
            err?.response?.data?.message ||
            err?.response?.data?.error ||
            'Invalid email or password.';
        } else {
          this.error =
            err?.response?.data?.message ||
            err?.response?.data?.error ||
            'Something went wrong. Please try again.';
        }
      } finally {
        this.isLoading = false;
      }
    },

    async handleResendVerification(emailFromForm) {
      const targetEmail = (emailFromForm || this.pendingEmail || '').trim();
      if (!targetEmail) return;

      this.resendingVerification = true;
      this.error = '';
      this.statusMessage = '';

      try {
        await resendVerification(targetEmail);
        this.statusMessage = 'If an unverified account exists for this address, a new verification email is on its way.';
      } catch (err) {
        if (err?.response?.status === 429) {
          this.error = 'Please wait a moment before requesting another email.';
        } else {
          this.error =
            err?.response?.data?.message ||
            err?.response?.data?.error ||
            'Something went wrong. Please try again.';
        }
      } finally {
        this.resendingVerification = false;
      }
    },

    async handleGoogleSignIn({ credential, error }) {
      this.error = '';
      this.statusMessage = '';

      if (error) {
        this.error = error;
        return;
      }

      if (!credential) {
        this.error = 'Google Sign-In did not return a credential. Please try again.';
        return;
      }

      this.isLoading = true;

      try {
        const data = await googleLogin(credential);

        if (data?.token) {
          setTimeout(() => {
            this.$router.push('/lessons');
          }, 800);
          return;
        }

        this.error = data?.message || 'Google Sign-In failed. Please try again.';
      } catch (err) {
        const status = err?.response?.status;
        const code = err?.response?.data?.code || err?.response?.data?.error;

        if (status === 400 && code === 'USE_GOOGLE_SIGNIN') {
          this.error = err?.response?.data?.message || 'Google Sign-In failed.';
        } else if (status === 400 && code === 'DISPOSABLE_EMAIL_NOT_ALLOWED') {
          this.error = err?.response?.data?.message || 'Disposable email addresses are not allowed.';
        } else {
          this.error =
            err?.response?.data?.message ||
            err?.response?.data?.error ||
            'Google Sign-In failed. Please try again.';
        }
      } finally {
        this.isLoading = false;
      }
    },
  },
};
</script>

<style scoped>
/* =============================
 * Wrapper — overflow safety
 * ============================= */
.landing-new {
  background-color: var(--color-bg);
  min-height: 100vh;
  width: 100%;
  max-width: 100%;
  overflow-x: hidden;
}

/* =============================
 * Hero Section — centered
 * ============================= */
.hero-section {
  padding: var(--space-6, 24px) 0;
  display: flex;
  justify-content: center;
  width: 100%;
}

@media (min-width: 1024px) {
  .hero-section {
    padding: var(--space-12, 48px) 0;
  }
}

.hero-grid {
  display: grid;
  grid-template-columns: 1fr;
  gap: var(--space-6, 24px);
  align-items: start;
  justify-items: center;
  width: 100%;
  max-width: 900px;
  margin: 0 auto;
}

@media (min-width: 1024px) {
  .hero-grid {
    grid-template-columns: 1fr 1fr;
    gap: var(--space-10, 40px);
    align-items: stretch;
    max-width: 1000px;
  }
}

/* Critical: allow grid children to shrink below their content size */
.hero-grid > * {
  min-width: 0;
  max-width: 100%;
}

.hero-grid__hero {
  display: flex;
  flex-direction: column;
  width: 100%;
  max-width: 440px;
  min-width: 0;
  margin: 0 auto;
}

.hero-grid__form {
  background-color: var(--color-bg-card);
  border-radius: var(--radius-xl, 24px);
  padding: var(--space-5, 20px);
  box-shadow: var(--shadow-card);
  display: flex;
  flex-direction: column;
  justify-content: center;
  width: 100%;
  max-width: 440px;
  min-width: 0;
  margin: 0 auto;
}

@media (min-width: 1024px) {
  .hero-grid__form {
    padding: var(--space-8, 32px);
  }
}

/* =============================
 * Sections
 * ============================= */
.section {
  padding: var(--space-6, 24px) 0;
}

@media (min-width: 1024px) {
  .section {
    padding: var(--space-12, 48px) 0;
  }
}

/* =============================
 * Features
 * ============================= */
.features-header {
  text-align: center;
  max-width: 640px;
  margin: 0 auto var(--space-8, 32px);
  padding: 0 var(--space-2, 8px);
}

.features-eyebrow {
  display: inline-flex;
  align-items: center;
  gap: var(--space-2, 8px);
  padding: var(--space-2, 8px) var(--space-4, 16px);
  background-color: rgba(88, 204, 2, 0.1);
  color: var(--color-primary);
  border-radius: var(--radius-pill, 999px);
  font-size: var(--font-size-xs, 12px);
  font-weight: var(--font-weight-black, 800);
  text-transform: uppercase;
  letter-spacing: 0.8px;
  margin-bottom: var(--space-4, 16px);
}

.features-title {
  font-size: var(--font-size-2xl, 24px);
  font-weight: var(--font-weight-black, 800);
  color: var(--color-text);
  margin-bottom: var(--space-3, 12px);
  line-height: var(--line-height-tight, 1.2);
  overflow-wrap: break-word;
}

@media (min-width: 768px) {
  .features-title {
    font-size: var(--font-size-3xl, 32px);
  }
}

@media (min-width: 1024px) {
  .features-title {
    font-size: var(--font-size-4xl, 40px);
  }
}

.features-subtitle {
  font-size: var(--font-size-base, 16px);
  color: var(--color-text-secondary, #777);
  line-height: var(--line-height-relaxed, 1.7);
  margin: 0;
  overflow-wrap: break-word;
}

.features-grid {
  display: grid;
  grid-template-columns: 1fr;
  gap: var(--space-5, 20px);
  width: 100%;
  max-width: 1200px;
  margin: 0 auto;
}

.features-grid > * {
  min-width: 0;
}

@media (min-width: 768px) {
  .features-grid {
    grid-template-columns: repeat(2, 1fr);
    gap: var(--space-6, 24px);
  }
}

@media (min-width: 1024px) {
  .features-grid {
    grid-template-columns: repeat(3, 1fr);
    gap: var(--space-6, 24px);
  }
}

/* =============================
 * Mobile Safety Net
 * ============================= */
@media (max-width: 480px) {
  .hero-section {
    padding: var(--space-4, 16px) 0;
  }

  .section {
    padding: var(--space-5, 20px) 0;
  }

  .hero-grid {
    gap: var(--space-5, 20px);
  }

  .hero-grid__hero,
  .hero-grid__form {
    max-width: 100%;
  }

  .hero-grid__form {
    padding: var(--space-4, 16px);
    border-radius: var(--radius-lg, 16px);
  }

  .features-header {
    padding: 0 var(--space-3, 12px);
    margin-bottom: var(--space-6, 24px);
  }

  .features-title {
    font-size: 22px;
  }

  .features-subtitle {
    font-size: 14px;
  }
}
</style>