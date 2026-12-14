<template>
  <div class="lessons-container">
    <DashboardHeader
      :streak="userStats.streakDays"
      :gems="userStats.totalXP"
      :hearts="5"
      :user-name="userName"
      :user-email="userEmail"
      active-nav="learn"
      @profile="handleProfile"
      @settings="handleSettings"
      @change-password="handleChangePassword"
      @logout="handleLogout"
      @link-google="handleLinkGoogle"
      @set-password="handleSetPassword"
      :auth-provider="authProvider"
    />

    <!-- Loading -->
    <div
      v-if="loading"
      class="lessons-loading"
      role="status"
      aria-live="polite"
      aria-busy="true"
    >
      <div class="spinner-border text-primary lessons-loading__spinner" aria-hidden="true">
        <span class="visually-hidden">Loading...</span>
      </div>
      <p class="mt-3 text-muted">Loading lessons...</p>
    </div>

    <!-- Error -->
    <div v-else-if="error" class="container-tight py-5">
      <div class="alert-error" role="alert">
        <h5>⚠️ Error</h5>
        <p>{{ error }}</p>
        <button
          type="button"
          class="btn-duo btn-duo-primary"
          :disabled="loading"
          @click="loadData"
        >
          Retry
        </button>
      </div>
    </div>

    <!-- Main Content -->
    <div v-else-if="currentLesson" class="container-tight main-content">
      <div class="row mt-4">
        <!-- LEFT: Lesson Path -->
        <div class="col-lg-3 mb-4">
          <div class="sticky-top pt-3">
            <LessonPathCard
              :lesson-path="lessonPath"
              :current-lesson-id="currentLesson._id"
              :stats="userStats"
              @select="selectLesson"
            />
          </div>
        </div>

        <!-- CENTER: Question Card -->
        <div class="col-lg-6 mb-4">
          <div class="lesson-card">
            <div class="lesson-card__header">
              <h4 class="lesson-card__title">{{ currentLesson.title }}</h4>
              <p class="lesson-card__desc">{{ currentLesson.description }}</p>

              <div class="lesson-card__meta">
                <div class="lesson-card__badges">
                  <span class="badge-duo">
                    <span class="badge-duo__label text-primary">⭐ XP:</span>
                    {{ currentLesson.xpReward }}
                  </span>
                  <span class="badge-duo">
                    <span class="badge-duo__label text-success">💎 Gems:</span>
                    {{ currentLesson.gemReward }}
                  </span>
                </div>
                <div class="lesson-card__progress-text">
                  Question {{ currentQuestionIndex + 1 }} of {{ currentLesson.questions.length }}
                </div>
              </div>

              <div class="progress-duo">
                <div class="progress-duo__bar" :style="{ width: lessonProgress + '%' }"></div>
              </div>
            </div>

            <div class="lesson-card__body">
              <!--
                NOTE: `:key` ensures the card resets when the question changes,
                so the translation input doesn't keep stale values.
              -->
              <QuestionCard
                v-if="!lessonCompleted"
                :key="`${currentLesson._id}-${currentQuestionIndex}`"
                :question="currentQuestion"
                :selected-answer="selectedAnswer"
                :translation-answer="translationAnswer"
                :answer-submitted="answerSubmitted"
                :english-words="englishWords"
                :spanish-words="spanishWords"
                @select-option="selectOption"
                @update:translation-answer="translationAnswer = $event"
                @check-translation="checkTranslation"
                @drag-start="dragStart"
                @drop="drop"
                @check-pairs="checkPairs"
              />

              <!-- Feedback -->
              <div
                v-if="feedbackMessage && !lessonCompleted"
                class="feedback-alert"
                :class="`feedback-alert--${feedbackType}`"
              >
                <b-icon :icon="feedbackIcon" scale="1.5" class="feedback-alert__icon"></b-icon>
                <div>
                  <strong>{{ feedbackTitle }}</strong><br />
                  {{ feedbackMessage }}
                </div>
              </div>

              <!-- AI Feedback -->
              <AIFeedback v-if="!lessonCompleted" ref="aiFeedback" />

              <!-- Action Buttons -->
              <div v-if="!lessonCompleted" class="action-buttons">
                <div class="action-buttons__row">
                  <button
                    type="button"
                    class="btn-duo btn-duo-outline action-buttons__hint"
                    :disabled="answerSubmitted"
                    @click="hint"
                  >
                    <b-icon icon="lightbulb" class="me-1"></b-icon>
                    <span>Hint</span>
                  </button>

                  <div class="action-buttons__slot">
                    <button
                      v-if="!answerSubmitted"
                      type="button"
                      class="btn-duo btn-duo-primary"
                      :disabled="!canSubmit"
                      @click="submitAnswer"
                    >
                      Submit Answer
                    </button>
                    <button
                      v-else
                      type="button"
                      class="btn-duo btn-duo-success"
                      @click="nextQuestion"
                    >
                      <span>{{ isLastQuestion ? 'Complete Lesson' : 'Next Question' }}</span>
                      <b-icon icon="arrow-right" class="ms-2"></b-icon>
                    </button>
                  </div>
                </div>
              </div>

              <!-- Lesson Complete -->
              <LessonComplete
                v-if="lessonCompleted"
                :lesson-title="currentLesson.title"
                :xp-reward="currentLesson.xpReward"
                :gem-reward="currentLesson.gemReward"
                @continue="continueLearning"
                @dashboard="continueLearning"
              />
            </div>
          </div>
        </div>

        <!-- RIGHT: Vocabulary + Tips -->
        <div class="col-lg-3 mb-4">
          <div class="sticky-top pt-3">
            <VocabularyCard
              :vocabulary="currentLesson.vocabulary || []"
              class="mb-4"
              @pronounce="pronounceWord"
            />
            <TipsCard />
          </div>
        </div>
      </div>
    </div>

    <!-- Confirm Modals -->
    <ConfirmModal
      :visible="showLogoutModal"
      icon="🚪"
      title="Are you sure you want to log out?"
      message="You are about to log out of your account. Continue?"
      confirm-text="Log Out"
      cancel-text="Cancel"
      @confirm="confirmLogout"
      @update:visible="showLogoutModal = $event"
    />

    <ConfirmModal
      :visible="showChangePasswordModal"
      icon="🔒"
      title="Change Password"
      message="Password change feature is coming soon."
      confirm-text="OK"
      cancel-text="Close"
      @confirm="showChangePasswordModal = false"
      @update:visible="showChangePasswordModal = $event"
    />
  </div>
</template>

<script>
import AIFeedback from './AIFeedback.vue';
import DashboardHeader from './dashboard/DashboardHeader.vue';
import LessonPathCard from './dashboard/LessonPathCard.vue';
import QuestionCard from './dashboard/QuestionCard.vue';
import VocabularyCard from './dashboard/VocabularyCard.vue';
import TipsCard from './dashboard/TipsCard.vue';
import LessonComplete from './dashboard/LessonComplete.vue';
import ConfirmModal from './ui/ConfirmModal.vue';
import { lessonsApi, progressApi, googleLogin, axiosInstance } from '@/axios';

// Dynamically load the Google Identity Services client script.
function loadGoogleIdentityServices() {
  return new Promise((resolve, reject) => {
    if (window.google && window.google.accounts) {
      resolve();
      return;
    }
    const existing = document.querySelector('script[src*="accounts.google.com/gsi/client"]');
    if (existing) {
      existing.onload = () => resolve();
      existing.onerror = reject;
      return;
    }
    const script = document.createElement('script');
    script.src = 'https://accounts.google.com/gsi/client';
    script.async = true;
    script.defer = true;
    script.onload = () => resolve();
    script.onerror = reject;
    document.head.appendChild(script);
  });
}

// Module-level guard so GIS initialize() only runs once per page load.
let lessonsGisInitialized = false;

export default {
  name: 'Lessons',
  components: {
    AIFeedback,
    DashboardHeader,
    LessonPathCard,
    QuestionCard,
    VocabularyCard,
    TipsCard,
    LessonComplete,
    ConfirmModal,
  },
  data() {
    return {
      userName: '',
      userEmail: '',

      lessonPath: [],
      currentLesson: null,
      userStats: {
        totalXP: 0,
        streakDays: 0,
        accuracy: 0,
        wordsLearned: 0,
      },

      loading: true,
      error: null,
      currentQuestionIndex: 0,
      selectedAnswer: null,
      translationAnswer: '',
      answerSubmitted: false,
      feedbackMessage: '',
      feedbackTitle: '',
      feedbackType: 'info',
      feedbackIcon: 'info-circle',
      lessonCompleted: false,

      englishWords: [],
      spanishWords: [],
      draggedItem: null,

      showLogoutModal: false,
      showChangePasswordModal: false,
      showSetPasswordModal: false,
      setPassword: '',
      authProvider: 'local',
    };
  },
  computed: {
    currentQuestion() {
      if (!this.currentLesson?.questions?.length) return {};
      return this.currentLesson.questions[this.currentQuestionIndex] || {};
    },
    isLastQuestion() {
      if (!this.currentLesson?.questions) return false;
      return this.currentQuestionIndex === this.currentLesson.questions.length - 1;
    },
    lessonProgress() {
      if (!this.currentLesson?.questions?.length) return 0;
      return ((this.currentQuestionIndex + 1) / this.currentLesson.questions.length) * 100;
    },
    canSubmit() {
      const type = this.currentQuestion?.type;
      if (type === 'multiple-choice') return this.selectedAnswer !== null;
      if (type === 'translation') return this.translationAnswer.trim().length > 0;
      if (type === 'match-pairs') return true;
      return false;
    },
  },
  methods: {
    // =========================
    // DATA LOADING
    // =========================
    async loadData() {
      this.loading = true;
      this.error = null;

      try {
        const [lessons, progress] = await Promise.all([
          lessonsApi.getAll(),
          progressApi.get().catch(() => ({
            completedLessons: [],
            totalXP: 0,
            streakDays: 0,
            accuracy: 0,
            wordsLearned: 0,
          })),
        ]);

        const completedIds = new Set(
          (progress.completedLessons || []).map((l) =>
            typeof l === 'string' ? l : l._id
          )
        );

        this.lessonPath = lessons.map((l, idx) => ({
          id: l._id,
          title: l.title,
          description: l.description,
          order: l.order || idx + 1,
          completed: completedIds.has(l._id),
          status: completedIds.has(l._id)
            ? 'completed'
            : idx === 0 || completedIds.has(lessons[idx - 1]?._id)
            ? 'current'
            : 'locked',
        }));

        this.userStats = {
          totalXP: progress.totalXP || 0,
          streakDays: progress.streakDays || 0,
          accuracy: progress.accuracy || 0,
          wordsLearned: progress.wordsLearned || 0,
        };

        const current =
          this.lessonPath.find((l) => l.status === 'current') || this.lessonPath[0];
        if (current) {
          await this.loadLesson(current.id);
        }
      } catch (e) {
        console.error('[loadData] error:', e);
        this.error = e.message || 'Failed to load data.';
      } finally {
        this.loading = false;
      }
    },

    async loadLesson(lessonId) {
      try {
        const lesson = await lessonsApi.getById(lessonId);
        if (!lesson) throw new Error('Lesson not found');

        this.currentLesson = lesson;
        this.currentQuestionIndex = 0;
        this.lessonCompleted = false;
        this.resetQuestionState();
      } catch (e) {
        this.error = e.message;
      }
    },

    // =========================
    // ANSWER HANDLING
    // =========================
    selectOption(index) {
      if (!this.answerSubmitted) this.selectedAnswer = index;
    },

    submitAnswer() {
      const type = this.currentQuestion?.type;

      if (type === 'multiple-choice') {
        if (this.selectedAnswer === null) return;
        const option = this.currentQuestion.options?.[this.selectedAnswer];
        const isCorrect = !!option?.correct;
        this.showFeedback(isCorrect);
        this.answerSubmitted = true;
        return;
      }

      if (type === 'translation') {
        this.checkTranslation();
        return;
      }

      if (type === 'match-pairs') {
        this.checkPairs();
        return;
      }
    },

    async checkTranslation() {
      if (!this.translationAnswer) return;

      const userAnswer = this.translationAnswer.toLowerCase().trim();
      const correctAnswer = (this.currentQuestion.correctAnswer || '')
        .toLowerCase()
        .trim();
      const isCorrect = userAnswer === correctAnswer;

      this.showFeedback(isCorrect);
      this.answerSubmitted = true;

      try {
        if (this.$refs.aiFeedback) {
          await this.$refs.aiFeedback.evaluate(this.translationAnswer, 'translation');
        }
      } catch (e) {
        console.error('AI evaluation failed:', e);
      }
    },

    checkPairs() {
      let allCorrect = true;
      for (let i = 0; i < this.englishWords.length; i++) {
        if (this.englishWords[i].pairId !== this.spanishWords[i].pairId) {
          allCorrect = false;
          break;
        }
      }
      this.showFeedback(allCorrect);
      this.answerSubmitted = true;
    },

    dragStart(wordId, language) {
      if (!this.answerSubmitted) {
        this.draggedItem = { id: wordId, language };
      }
    },

    drop(targetId, targetLanguage) {
      if (!this.draggedItem || this.answerSubmitted) return;

      const { language: draggedLang, id: draggedId } = this.draggedItem;
      if (draggedLang === targetLanguage) return;

      const fromList = draggedLang === 'english' ? this.englishWords : this.spanishWords;
      const toList = targetLanguage === 'english' ? this.englishWords : this.spanishWords;

      const fromIdx = fromList.findIndex((w) => w.id === draggedId);
      const toIdx = toList.findIndex((w) => w.id === targetId);
      if (fromIdx === -1 || toIdx === -1) return;

      const temp = fromList[fromIdx];
      fromList[fromIdx] = toList[toIdx];
      toList[toIdx] = temp;

      this.draggedItem = null;
    },

    showFeedback(isCorrect) {
      if (isCorrect) {
        this.feedbackType = 'success';
        this.feedbackIcon = 'check-circle';
        this.feedbackTitle = 'Correct!';
        this.feedbackMessage = 'Great job! You earned 5 XP.';
        this.userStats.totalXP += 5;
      } else {
        this.feedbackType = 'danger';
        this.feedbackIcon = 'exclamation-circle';
        this.feedbackTitle = 'Not quite right';

        if (this.currentQuestion.type === 'multiple-choice') {
          const correctOption = this.currentQuestion.options.find((o) => o.correct);
          this.feedbackMessage = `The correct answer is: "${correctOption?.text || '—'}"`;
        } else if (this.currentQuestion.type === 'translation') {
          this.feedbackMessage = `The correct translation is: "${this.currentQuestion.correctAnswer}"`;
        } else {
          this.feedbackMessage = 'Try matching the pairs again.';
        }
      }
    },

    nextQuestion() {
      if (this.isLastQuestion) {
        this.completeLesson();
      } else {
        this.currentQuestionIndex++;
        this.resetQuestionState();
      }
    },

    resetQuestionState() {
      this.selectedAnswer = null;
      this.translationAnswer = '';
      this.answerSubmitted = false;
      this.feedbackMessage = '';

      if (this.$refs.aiFeedback) this.$refs.aiFeedback.close();

      if (this.currentQuestion.type === 'match-pairs') this.initPairs();
    },

    initPairs() {
      const pairs = this.currentQuestion.pairs || [];
      this.englishWords = this.shuffleArray(
        pairs.map((p, i) => ({ id: i, text: p.english, pairId: i }))
      );
      this.spanishWords = this.shuffleArray(
        pairs.map((p, i) => ({ id: i + 100, text: p.spanish, pairId: i }))
      );
    },

    shuffleArray(array) {
      return [...array].sort(() => Math.random() - 0.5);
    },

    async completeLesson() {
      this.lessonCompleted = true;

      const idx = this.lessonPath.findIndex((l) => l.id === this.currentLesson._id);
      if (idx !== -1) {
        this.lessonPath[idx].completed = true;
        this.lessonPath[idx].status = 'completed';
        if (idx + 1 < this.lessonPath.length) {
          this.lessonPath[idx + 1].status = 'current';
        }
      }

      this.userStats.totalXP += this.currentLesson.xpReward || 0;
      this.userStats.wordsLearned += this.currentLesson.vocabulary?.length || 0;

      try {
        await progressApi.update({
          lessonId: this.currentLesson._id,
          xp: this.currentLesson.xpReward || 0,
          words: this.currentLesson.vocabulary?.length || 0,
        });
      } catch (e) {
        console.warn('Progress update failed:', e);
      }
    },

    hint() {
      this.feedbackType = 'warning';
      this.feedbackIcon = 'lightbulb';
      this.feedbackTitle = 'Hint';

      if (this.currentQuestion.type === 'multiple-choice') {
        const correctIdx = this.currentQuestion.options.findIndex((o) => o.correct);
        this.feedbackMessage =
          correctIdx % 2 === 0
            ? 'The correct answer is in the first or third position.'
            : 'The correct answer is in the second or fourth position.';
      } else if (this.currentQuestion.type === 'translation') {
        const answer = this.currentQuestion.correctAnswer || '';
        const partial = answer.substring(0, Math.floor(answer.length / 2)) + '...';
        this.feedbackMessage = `Starts with: "${partial}"`;
      } else {
        this.feedbackMessage = 'Try matching the first pair.';
      }
    },

    // =========================
    // NAVIGATION
    // =========================
    async selectLesson(lesson) {
      if (lesson.status === 'locked') return;
      await this.loadLesson(lesson.id);
    },

    pronounceWord(word) {
      if ('speechSynthesis' in window) {
        const u = new SpeechSynthesisUtterance(word);
        u.lang = 'en-US';
        speechSynthesis.speak(u);
      }
    },

    async continueLearning() {
      const next = this.lessonPath.find((l) => l.status === 'current');
      if (next) await this.loadLesson(next.id);
    },

    // =========================
    // MODAL / DROPDOWN HANDLERS
    // =========================
    handleProfile() {
      console.log('[profile] Profile page');
    },

    handleSettings() {
      console.log('[settings] Settings page');
    },

    handleChangePassword() {
      this.showChangePasswordModal = true;
    },

    handleLogout() {
      this.showLogoutModal = true;
    },

    confirmLogout() {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      this.$router.push('/');
    },

    // =========================
    // ACCOUNT LINKING
    // =========================
    async handleLinkGoogle() {
      // Trigger Google Sign-In to link this email/password account with Google.
      try {
        await loadGoogleIdentityServices();
      } catch {
        this.showErrorModal('Google Identity Services failed to load.');
        return;
      }

      if (!window.google?.accounts?.id) {
        this.showErrorModal('Google Sign-In is not available.');
        return;
      }

      const clientId = (import.meta.env.VITE_GOOGLE_CLIENT_ID || '').trim();
      if (!clientId) {
        console.error(
          '[DuoBingo] VITE_GOOGLE_CLIENT_ID is empty — Google Sign-In is not configured.'
        );
        this.showErrorModal('Google Sign-In is not configured.');
        return;
      }

      // Initialize GIS with the client ID — required before prompt()/retrieve().
      // Use the exact GIS config schema: `client_id` (snake_case), not `clientId`.
      if (!lessonsGisInitialized) {
        try {
          window.google.accounts.id.initialize({
            client_id: clientId,
            callback: (response) => {
              if (response?.credential) {
                this.completeGoogleLink(response.credential);
              }
            },
            use_fedcm_for_prompt: true,
          });
          lessonsGisInitialized = true;
        } catch {
          this.showErrorModal('Google Identity Services initialization failed.');
          return;
        }
      }

      // Programmatic prompt without legacy One Tap moment callbacks
      // (isNotDisplayed / isSkippedMoment) that break under FedCM.
      window.google.accounts.id.prompt((_notification) => {
        window.google.accounts.id.retrieve((response) => {
          if (response?.credential) {
            this.completeGoogleLink(response.credential);
          }
        });
      });
    },

    async completeGoogleLink(credential) {
      try {
        const data = await googleLogin(credential);
        if (data?.token) {
          const user = data.user || {};
          localStorage.setItem('token', data.token);
          localStorage.setItem('user', JSON.stringify(user));
          this.authProvider = user.authProvider || 'hybrid';
          this.showErrorModal('Google account linked successfully.');
        }
      } catch (err) {
        this.showErrorModal(
          err?.response?.data?.message || 'Could not link Google account.'
        );
      }
    },

    handleSetPassword() {
      this.showSetPasswordModal = true;
    },

    async submitSetPassword() {
      if (!this.setPassword?.trim()) return;
      try {
        const data = await axiosInstance.post('/auth/link-password', {
          password: this.setPassword,
        });
        if (data?.token) {
          const user = data.user || {};
          localStorage.setItem('token', data.token);
          localStorage.setItem('user', JSON.stringify(user));
          this.authProvider = user.authProvider || 'hybrid';
          this.showSetPasswordModal = false;
          this.setPassword = '';
          this.showErrorModal('Password set. You can now sign in with email or Google.');
        }
      } catch (err) {
        this.showErrorModal(
          err?.response?.data?.message || 'Could not set password.'
        );
      }
    },
  },
  async mounted() {
    const token = localStorage.getItem('token');
    if (!token) {
      this.$router.push('/');
      return;
    }

    try {
      const payload = JSON.parse(atob(token.split('.')[1]));
      this.userEmail = payload.email || '';
      this.userName = this.userEmail ? this.userEmail.split('@')[0] : 'User';
    } catch (e) {
      console.warn('[auth] Invalid token:', e.message);
    }

    await this.loadData();
  },
};
</script>

<style scoped>
.lessons-container {
  background-color: #ffffff;
  min-height: 100vh;
  width: 100%;
  max-width: 100%;
  overflow-x: hidden;
}

.main-content {
  padding-top: clamp(12px, 2.5vw, 20px);
  padding-bottom: clamp(24px, 5vw, 40px);
}

:deep(.sticky-top) {
  z-index: 1 !important;
}

/* =============================
   Loading
   ============================= */
.lessons-loading {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  min-height: min(60vh, 520px);
  padding: clamp(16px, 4vw, 32px);
  text-align: center;
}

.lessons-loading__spinner {
  width: clamp(2.5rem, 6vw, 3rem);
  height: clamp(2.5rem, 6vw, 3rem);
}

/* =============================
   Error Box
   ============================= */
.alert-error {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: var(--space-fluid-2, 8px);
  background-color: #FEF2F2;
  border: 2px solid #FCA5A5;
  border-radius: var(--radius-md, 12px);
  padding: var(--space-fluid-5, 20px);
  color: #991B1B;
  min-width: 0;
  overflow-wrap: anywhere;
}
.alert-error h5 {
  color: #991B1B;
  margin-bottom: var(--space-fluid-2, 8px);
}
.alert-error p {
  margin-bottom: var(--space-fluid-3, 12px);
  word-break: break-word;
  overflow-wrap: anywhere;
}

/* =============================
   Lesson Card
   ============================= */
.lesson-card {
  background-color: var(--color-bg-card, #ffffff);
  border-radius: var(--radius-lg, 16px);
  box-shadow: var(--shadow-card, 0 2px 8px rgba(0, 0, 0, 0.06));
  overflow: hidden;
  width: 100%;
  min-width: 0;
}

.lesson-card__header {
  background-color: #ffffff;
  padding: var(--space-fluid-5, 20px) var(--space-fluid-5, 20px) 0;
}

.lesson-card__title {
  font-size: var(--font-size-fluid-xl, 20px);
  font-weight: var(--font-weight-bold, 700);
  margin-bottom: var(--space-1, 4px);
  line-height: var(--line-height-tight, 1.2);
  overflow-wrap: anywhere;
}

.lesson-card__desc {
  color: var(--color-text-secondary, #777);
  margin: 0;
  font-size: var(--font-size-fluid-base, 16px);
  overflow-wrap: anywhere;
}

.lesson-card__meta {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  align-items: center;
  margin-top: var(--space-fluid-3, 12px);
  gap: var(--space-fluid-2, 8px);
}

.lesson-card__badges {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: var(--space-fluid-2, 8px);
  min-width: 0;
}

.badge-duo {
  display: inline-flex;
  align-items: center;
  gap: clamp(2px, 0.5vw, 4px);
  padding: clamp(3px, 0.6vw, 5px) clamp(8px, 1.4vw, 11px);
  background-color: #f7f7f7;
  border-radius: var(--radius-pill, 999px);
  font-size: var(--font-size-fluid-sm, 14px);
  font-weight: var(--font-weight-medium, 500);
  max-width: 100%;
  min-width: 0;
  flex: 0 1 auto;
}

.badge-duo__label {
  font-weight: var(--font-weight-bold, 700);
  overflow-wrap: anywhere;
}

.lesson-card__progress-text {
  color: var(--color-text-secondary, #777);
  font-size: var(--font-size-fluid-sm, 14px);
  text-align: right;
  min-width: 0;
  overflow-wrap: anywhere;
}

.progress-duo {
  width: 100%;
  height: clamp(5px, 0.8vw, 7px);
  background-color: #f0f0f0;
  border-radius: var(--radius-pill, 999px);
  margin-top: var(--space-fluid-3, 12px);
  overflow: hidden;
}

.progress-duo__bar {
  height: 100%;
  background-color: var(--color-primary, #58cc02);
  border-radius: inherit;
  transition: width 0.3s ease;
}

.lesson-card__body {
  padding: var(--space-fluid-5, 20px);
  min-width: 0;
}

/* =============================
   Feedback Alert
   ============================= */
.feedback-alert {
  display: flex;
  align-items: flex-start;
  gap: var(--space-fluid-3, 12px);
  padding: var(--space-fluid-4, 16px);
  border-radius: var(--radius-md, 12px);
  border-left: 4px solid transparent;
  margin-top: var(--space-fluid-4, 16px);
  margin-bottom: var(--space-fluid-5, 20px);   /* ← Kritik: butonlarla arası */
  min-width: 0;
  overflow-wrap: anywhere;
  animation: slideInFeedback 0.25s ease;
}

@keyframes slideInFeedback {
  from {
    opacity: 0;
    transform: translateY(-8px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

.feedback-alert__icon {
  flex-shrink: 0;
  margin-top: 2px;
}

.feedback-alert--success {
  background-color: #F0FDF4;
  border-left-color: #22C55E;
  color: #166534;
}
.feedback-alert--success .feedback-alert__icon {
  color: #22C55E;
}

.feedback-alert--danger {
  background-color: #FEF2F2;
  border-left-color: #EF4444;
  color: #991B1B;
}
.feedback-alert--danger .feedback-alert__icon {
  color: #EF4444;
}

.feedback-alert--warning {
  background-color: #FFFBEB;
  border-left-color: #F59E0B;
  color: #92400E;
}
.feedback-alert--warning .feedback-alert__icon {
  color: #F59E0B;
}

.feedback-alert--info {
  background-color: #EFF6FF;
  border-left-color: #3B82F6;
  color: #1E40AF;
}
.feedback-alert--info .feedback-alert__icon {
  color: #3B82F6;
}

/* =============================
   Action Buttons Bar
   ============================= */
.action-buttons {
  padding-top: var(--space-fluid-5, 20px);
  margin-top: var(--space-fluid-4, 16px);
  border-top: 2px solid var(--color-border-light, #f0f0f0);
}

.action-buttons__row {
  display: flex;
  align-items: stretch;
  flex-wrap: wrap;
  gap: var(--space-fluid-2, 8px);
  min-width: 0;
}

.action-buttons__row > .btn-duo,
.action-buttons__slot {
  flex: 1 1 min(160px, 100%);
  min-width: 0;
}

.action-buttons__slot {
  display: flex;
}

.action-buttons__slot .btn-duo {
  width: 100%;
  min-width: 0;
}

.action-buttons .btn-duo {
  min-width: min(140px, 100%);
}

/* =============================
   Tablet / narrow columns
   ============================= */
@media (max-width: 991px) {
  .lesson-card__meta {
    grid-template-columns: minmax(0, 1fr) auto;
  }
}

/* =============================
   Mobile tweaks
   ============================= */
@media (max-width: 560px) {
  .lesson-card__meta {
    grid-template-columns: minmax(0, 1fr);
    align-items: flex-start;
  }

  .lesson-card__progress-text {
    text-align: left;
  }

  .action-buttons__row {
    flex-direction: column;
    align-items: stretch;
  }

  .action-buttons__row > .btn-duo,
  .action-buttons__slot {
    flex: 1 1 auto;
    width: 100%;
  }
}

@media (max-width: 480px) {
  .lesson-card {
    border-radius: var(--radius-md, 12px);
  }

  .lesson-card__header {
    padding: var(--space-fluid-4, 16px) var(--space-fluid-4, 16px) 0;
  }

  .lesson-card__body {
    padding: var(--space-fluid-4, 16px);
  }

  /* Feedback alert: compact on mobile */
  .feedback-alert {
    padding: var(--space-fluid-3, 12px);
    gap: var(--space-fluid-2, 8px);
    font-size: var(--font-size-fluid-sm, 14px);
    margin-top: var(--space-fluid-3, 12px);
    margin-bottom: var(--space-fluid-4, 16px);
  }

  .feedback-alert__icon {
    font-size: 14px;
  }

  /* Action buttons: smaller on mobile */
  .action-buttons {
    padding-top: var(--space-fluid-4, 16px);
    margin-top: var(--space-fluid-3, 12px);
  }

  .action-buttons .btn-duo {
    font-size: var(--font-size-fluid-xs, 12px);
    padding: 11px 14px;
    letter-spacing: 0.4px;
  }
}
</style>