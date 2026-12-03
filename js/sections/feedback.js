(function () {
  "use strict";

  const ABUSIVE_WORDS = [
    "asshole", "bastard", "bitch", "bullshit", "cunt", "dick", "faggot",
    "fuck", "motherfucker", "nigger", "piss", "prick", "shit", "slut",
    "whore", "gaand", "gandu", "harami", "kutta", "madarchod", "mc",
    "randi", "bhosd", "chutiya", "bc", "bsdk"
  ];

  function containsAbusiveLanguage(value) {
    const normalized = String(value || "")
      .toLowerCase()
      .replace(/[\W_]+/g, " ")
      .trim();
    return ABUSIVE_WORDS.some(word => new RegExp(`(^|\\s)${word}(?=\\s|$)`, "i").test(normalized));
  }

  function getCurrentUserDetails() {
    const user = window.currentUserAuth || {};
    const metadata = user.user_metadata || {};
    return {
      userName: String(window.currentEmployeeName || metadata.full_name || metadata.name || "").trim(),
      userEmail: String(user.email || "").trim()
    };
  }

  async function submitFeedback(form) {
    const submitButton = form.querySelector('button[type="submit"]');
    const status = form.querySelector(".feedback-status");
    const messageField = form.elements.message;
    const categoryField = form.elements.category;
    if (!submitButton || !status || !messageField || !categoryField) return;

    if (containsAbusiveLanguage(messageField.value)) {
      status.className = "feedback-status is-error";
      status.textContent = "Please remove abusive language before sending.";
      return;
    }

    submitButton.disabled = true;
    status.className = "feedback-status is-pending";
    status.textContent = "Sending...";
    try {
      const response = await fetch("/api/feedback", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          category: categoryField.value,
          message: messageField.value,
          ...getCurrentUserDetails()
        })
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error || "Feedback could not be sent.");
      form.reset();
      status.className = "feedback-status is-success";
      status.textContent = data.message || "Thank you. Your feedback has been sent.";
    } catch (error) {
      console.error("Could not submit feedback:", error);
      status.className = "feedback-status is-error";
      status.textContent = error.message || "Feedback could not be sent. Please try again.";
    } finally {
      submitButton.disabled = false;
    }
  }

  document.querySelectorAll(".feedback-form").forEach(form => {
    form.addEventListener("submit", event => {
      event.preventDefault();
      submitFeedback(form);
    });
  });
})();
