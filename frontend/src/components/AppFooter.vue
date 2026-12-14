<template>
  <div class="footer">
    <div class="container">
      <footer class="footer mt-auto py-4">
        <div class="row">
          <div class="col-12 footer-section">
            <h5 class="fw-bold">Duobingo</h5>
            <p class="text-white mb-3">
              Open-source AI-assisted Spanish learning platform.
            </p>
            <ul class="list-unstyled d-flex justify-content-center gap-3 flex-wrap">
              <li>
                <a
                  href="https://github.com/ongunakaycom/duobingo-ai-language-app"
                  target="_blank"
                  rel="noopener noreferrer"
                  class="text-white text-decoration-none"
                >
                  GitHub Repository
                </a>
              </li>
              <li>
                <a
                  href="https://github.com/ongunakaycom/duobingo-ai-language-app/blob/main/SECURITY.md"
                  target="_blank"
                  rel="noopener noreferrer"
                  class="text-white text-decoration-none"
                >
                  Security Policy
                </a>
              </li>
              <li>
                <a
                  href="https://ongunakay.com"
                  target="_blank"
                  rel="noopener noreferrer"
                  class="text-white text-decoration-none"
                >
                  Author Portfolio
                </a>
              </li>
              <li>
                <a
                  href="mailto:info@ongunakay.com"
                  class="text-white text-decoration-none"
                >
                  Contact
                </a>
              </li>
            </ul>
          </div>
        </div>
      </footer>
    </div>
  </div>
</template>

<script>
export default {
  name: 'FooterComponent',
};
</script>

<style scoped>
.footer {
  background-color: #58cc02;
  padding: 20px 0;
  text-align: center;
}

.footer-section h5 {
  color: #ffffff;
  font-size: 1.5rem;
  margin-bottom: var(--space-3, 12px);
}

.footer-section p {
  color: rgba(255, 255, 255, 0.9);
  font-size: var(--font-size-base, 16px);
  max-width: 480px;
  margin-left: auto;
  margin-right: auto;
}

@media (max-width: 768px) {
  .footer {
    text-align: center;
  }
}
</style>