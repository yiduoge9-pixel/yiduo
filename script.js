const STORAGE_KEY = "miscommunicationMachineState_v10_simplified_receipt";
const MESSAGE_LIMIT = 120;
const REPAIRED_MESSAGE_LIMIT = 260;

function getDefaultState() {
  return {
    step: 1,
    maxStep: 1,
    message: "",
    scenario: "",
    tone: "",
    intensity: "medium",
    repair: "",
    repairedMessage: "",
    misreadings: {},
    receipt: {},
    usedDemo: false,
    feedback: {
      clarity: "",
      meaningfulStep: ""
    }
  };
}

const state = getDefaultState();

const presetMessages = [
  "I'm fine.",
  "No worries.",
  "Can we talk later?",
  "Maybe we should change this part.",
  "I don’t fully understand the feedback.",
  "我没事。",
  "没问题。",
  "迟点再说。"
];

const scenarios = [
  {
    id: "group",
    title: "Group Project Chat",
    tag: "Deadline Pressure",
    description: "You send this message after seeing unfinished work in a shared project chat.",
    contextNote: "11:48 PM, one day before deadline. Neutral suggestions can feel sharper under pressure.",
    platform: "Group Chat",
    risk: 8
  },
  {
    id: "tutor",
    title: "Email to Tutor",
    tag: "Academic Distance",
    description: "You are writing to your tutor because you want to understand feedback without sounding defensive.",
    contextNote: "Academic distance can make polite writing feel overly formal or emotionally careful.",
    platform: "Email",
    risk: 10
  },
  {
    id: "internship",
    title: "Message to Recruiter",
    tag: "Professional Risk",
    description: "You are replying to a recruiter and trying to sound capable, flexible and serious.",
    contextNote: "Professional pressure can make short messages feel less confident or too cautious.",
    platform: "Recruiter Message",
    risk: 12
  },
  {
    id: "friend",
    title: "Friend Conversation",
    tag: "Emotional Closeness",
    description: "Your friend asks if you are okay after you suddenly became quiet. You reply briefly because you are tired, not because you want to push them away.",
    contextNote: "In close relationships, short replies can feel more personal. A simple “I'm fine” may be read as distance, anger or hidden sadness.",
    platform: "Private Chat",
    risk: 8
  },
  {
    id: "translation",
    title: "Chinese-English Translation",
    tag: "Translation Gap",
    description: "The sentence moves between Chinese and English. Politeness, indirectness and emotional distance may change in translation.",
    contextNote: "Cultural assumptions can reshape the emotional meaning of a sentence.",
    platform: "Bilingual Message",
    risk: 18
  },
  {
    id: "cantonese",
    title: "Chinese-Cantonese Translation",
    tag: "Cantonese Local Tone",
    description: "Mandarin-style or written Chinese wording enters Cantonese communication. Warmth, humour, rhythm and relationship distance may shift.",
    contextNote: "Cantonese can carry social cues through particles, rhythm and local expressions.",
    platform: "Hong Kong / Cantonese Context",
    risk: 16
  }
];

const tones = [
  {
    id: "polite",
    title: "Polite",
    description: "You want to be respectful and avoid putting pressure on the other person.",
    meant: "I am trying to be considerate.",
    received: "You sound distant.",
    risk: 3
  },
  {
    id: "anxious",
    title: "Anxious",
    description: "You are worried, but you do not want your concern to appear too obvious.",
    meant: "I am unsure and need reassurance.",
    received: "You sound hesitant.",
    risk: 8
  },
  {
    id: "tired",
    title: "Tired",
    description: "You are exhausted, so your reply becomes shorter than usual.",
    meant: "I am tired, but I still care.",
    received: "You sound cold and uninterested.",
    risk: 12
  },
  {
    id: "honest",
    title: "Honest",
    description: "You want to express your real opinion clearly and sincerely.",
    meant: "I want to be clear, not hurtful.",
    received: "You sound critical.",
    risk: 6
  },
  {
    id: "indirect",
    title: "Indirect",
    description: "You soften your words because you do not want to sound too direct.",
    meant: "I am trying to protect the relationship.",
    received: "You sound unclear or avoidant.",
    risk: 14
  },
  {
    id: "formal",
    title: "Formal",
    description: "You want to sound professional, respectful and well-organised.",
    meant: "I am trying to be professional.",
    received: "You sound stiff and emotionally distant.",
    risk: 10
  }
];

const repairOptions = [
  {
    id: "clarify",
    title: "Clarify Directly",
    effect: "Misunderstanding is reduced, but the conversation becomes more serious.",
    result: "Your intention becomes clearer, although the emotional tone may feel heavier.",
    scoreChange: -20
  },
  {
    id: "context",
    title: "Add Context",
    effect: "Context is restored, but the message becomes longer and more careful.",
    result: "The other person understands the background better, but the exchange feels more managed.",
    scoreChange: -24
  },
  {
    id: "rewrite",
    title: "Rewrite the Message",
    effect: "Tone improves, but the original emotion becomes softened.",
    result: "The message becomes easier to read, but some emotional truth is reduced.",
    scoreChange: -18
  },
  {
    id: "silent",
    title: "Stay Silent",
    effect: "The conversation ends, but the misunderstanding remains.",
    result: "The conflict is delayed rather than repaired.",
    scoreChange: 10
  }
];

const intensityMap = {
  low: { title: "Low", score: -5 },
  medium: { title: "Medium", score: 0 },
  high: { title: "High", score: 12 }
};

const content = document.getElementById("content");
const progressFill = document.getElementById("progressFill");
const progressBar = document.querySelector(".progress-bar");
const stepButtons = document.querySelectorAll(".step");
const experienceSection = document.getElementById("experienceSection");

const aboutModal = document.getElementById("aboutModal");
const aboutCard = aboutModal ? aboutModal.querySelector(".modal-card") : null;
const caseStudyModal = document.getElementById("caseStudyModal");
const caseStudyCard = caseStudyModal ? caseStudyModal.querySelector(".modal-card") : null;

let lastFocusedElement = null;
let activeModal = null;

function render() {
  updateSteps();
  updateProgress();

  const renderCurrentStep = renderers[state.step];
  if (renderCurrentStep) renderCurrentStep();
}

function updateSteps() {
  stepButtons.forEach((button) => {
    const step = Number(button.dataset.step);
    const locked = step > state.maxStep;

    button.classList.remove("active", "finished");
    button.removeAttribute("aria-current");
    button.setAttribute("aria-disabled", locked ? "true" : "false");
    button.disabled = locked;

    if (step === state.step) {
      button.classList.add("active");
      button.setAttribute("aria-current", "step");
    }

    if (step < state.step && step <= state.maxStep) {
      button.classList.add("finished");
    }
  });
}

function updateProgress() {
  const percentage = (state.step / 8) * 100;

  if (progressFill) progressFill.style.width = `${percentage}%`;
  if (progressBar) progressBar.setAttribute("aria-valuenow", String(state.step));
}

function setStep(step) {
  if (step < 1 || step > 8) return;

  state.step = step;
  state.maxStep = Math.max(state.maxStep, step);
  saveState();
  render();
}

function previousStep() {
  setStep(state.step - 1);
}

function showExperience() {
  document.body.classList.remove("landing-mode");

  if (experienceSection) {
    experienceSection.scrollIntoView({
      behavior: "auto",
      block: "start"
    });
  }
}

function backToLanding() {
  document.body.classList.add("landing-mode");

  window.scrollTo({
    top: 0,
    behavior: "auto"
  });
}

function createActionButtons(backText, nextText, nextAction) {
  return `
    <div class="actions">
      <button class="btn secondary" data-action="previous">${h(backText)}</button>
      <button class="btn" data-action="${h(nextAction)}">${h(nextText)}</button>
    </div>
  `;
}

function createReceiptActions() {
  return `
    <div class="actions">
      <button class="btn secondary" data-action="previous">Back</button>
      <button class="btn" data-action="download-receipt">Download Receipt</button>
      <button class="btn secondary" data-action="open-case-study">View Case Study</button>
      <button class="btn danger" data-action="restart">Restart</button>
    </div>
  `;
}

function createOptionCards(items, selectedId, action, isRed = false) {
  return items.map((item) => `
    <div
      class="option-card ${isRed ? "red" : ""} ${selectedId === item.id ? "selected" : ""}"
      data-action="${h(action)}"
      data-id="${h(item.id)}"
      role="button"
      tabindex="0">
      <div class="meta-line">${h(item.tag || item.title)}</div>
      <h3>${h(item.title)}</h3>
      <p>${h(item.description || item.effect)}</p>
      <p>${h(item.contextNote || item.result || "")}</p>
    </div>
  `).join("");
}

function renderStep1() {
  content.innerHTML = `
    <div class="card compact-step">
      <div class="kicker">Step 1 / How It Works</div>

      <h2>Write. Misread. Repair.</h2>

      <p>
        This interactive experience turns a short message into a visible communication journey.
      </p>

      <div class="flow-strip" aria-label="Interaction flow">
        <div>
          <strong>1</strong>
          <span>Input Message</span>
        </div>

        <div>
          <strong>2</strong>
          <span>Choose Context</span>
        </div>

        <div>
          <strong>3</strong>
          <span>Reveal Misreading</span>
        </div>

        <div>
          <strong>4</strong>
          <span>Repair Meaning</span>
        </div>

        <div>
          <strong>5</strong>
          <span>Download Receipt</span>
        </div>
      </div>

      <div class="demo-panel">
        <div class="demo-card">
          <h3>Start with My Message</h3>

          <p>
            Write your own message and see how it might be interpreted in different social, cultural and language contexts.
          </p>

          <div class="actions">
            <button class="btn" data-action="start-own">Start with My Message</button>
          </div>
        </div>

        <div class="system-card">
          <h3>Use Demo Message</h3>

          <p>
            Try a prepared case: “I'm fine.” The demo lets you continue through context, intention, misreading and repair.
          </p>

          <div class="actions">
            <button class="btn danger" data-action="start-demo">Use Demo Message</button>
          </div>
        </div>
      </div>

      <div class="score-note">
        <strong>Project note:</strong> This project turns invisible communication gaps into a visible, testable and repairable experience.
      </div>

      <div class="actions">
        <button class="btn secondary" data-action="back-to-landing">Back to Intro</button>
        <button class="btn secondary" data-action="open-case-study">View Portfolio Case Study</button>
      </div>
    </div>
  `;
}

function renderStep2() {
  const messageLength = state.message.length;

  const demoNote = state.usedDemo ? `
    <div class="score-note">
      <strong>Demo mode:</strong> The message has been prepared for a friend conversation case. Continue to choose the context, intention and repair method yourself.
    </div>
  ` : "";

  content.innerHTML = `
    <div class="card">
      <div class="kicker">Step 2 / Message Input</div>

      <h2>What do you want to say?</h2>

      <p>
        Enter a message or select a preset sentence. Short messages often carry missing emotional information, so the system will later reinterpret this sentence through context, tone and digital distance.
      </p>

      ${demoNote}

      <div class="chat-shell">
        <div class="chat-row machine">
          <div class="message-bubble">Machine: What do you want to say?</div>
        </div>

        <div class="chat-row user">
          <div class="message-bubble" id="currentMessagePreview">
            You: ${state.message ? h(state.message) : "Waiting for your message..."}
          </div>
        </div>

        <textarea
          id="messageInput"
          maxlength="${MESSAGE_LIMIT}"
          placeholder="Type your message here...">${h(state.message)}</textarea>

        <p class="input-hint">
          <strong id="characterCount">${messageLength}</strong> / ${MESSAGE_LIMIT} characters. Short messages are more likely to lose tone.
        </p>

        <div class="chips">
          ${presetMessages.map((message) => `
            <button
              class="chip ${state.message === message ? "selected" : ""}"
              data-action="choose-preset"
              data-message="${h(message)}">
              ${h(message)}
            </button>
          `).join("")}
        </div>

        <div id="messageWarning"></div>
      </div>

      ${createActionButtons("Back", "Continue", "continue-message")}
    </div>
  `;
}

function renderStep3() {
  const demoNote = state.usedDemo ? `
    <div class="score-note">
      <strong>Suggested demo context:</strong> Choose “Friend Conversation” to follow the prepared case.
    </div>
  ` : "";

  content.innerHTML = `
    <div class="card">
      <div class="kicker">Step 3 / Communication Context</div>

      <h2>A message is never read alone.</h2>

      <p>
        Choose the pressure around the message. The same sentence can shift meaning depending on platform, relationship, deadline and cultural environment.
      </p>

      ${demoNote}

      <div class="option-grid">
        ${createOptionCards(scenarios, state.scenario, "select-scenario")}
      </div>

      <div id="scenarioWarning"></div>

      ${createActionButtons("Back", "Continue", "continue-scenario")}
    </div>
  `;
}

function renderStep4() {
  const intensity = intensityMap[state.intensity];

  const demoNote = state.usedDemo ? `
    <div class="score-note">
      <strong>Suggested demo intention:</strong> Choose “Tired” and set intensity to “High”.
    </div>
  ` : "";

  content.innerHTML = `
    <div class="card">
      <div class="kicker">Step 4 / Real Intention</div>

      <h2>What did you actually mean?</h2>

      <p>
        This step separates intention from perception. The system first asks what you meant, then shows how that meaning may be received differently.
      </p>

      ${demoNote}

      <div class="option-grid">
        ${createOptionCards(tones, state.tone, "select-tone", true)}
      </div>

      <div class="range-panel">
        <label>
          <span>How strong is this feeling?</span>
          <span class="range-value" id="intensityText">${h(intensity.title)}</span>
        </label>

        <input id="intensityRange" type="range" min="0" max="2" value="${getIntensityIndex()}" />

        <div class="range-labels">
          <span>Low</span>
          <span>Medium</span>
          <span>High</span>
        </div>
      </div>

      <div id="toneWarning"></div>

      ${createActionButtons("Back", "Continue", "continue-tone")}
    </div>
  `;
}

function renderStep5() {
  if (!state.misreadings.literal) createMisreadings();

  content.innerHTML = `
    <div class="card">
      <div class="kicker">Step 5 / Misread</div>

      <h2>The machine begins to misread.</h2>

      <p>
        The scan does not produce a correct answer. It simulates how digital systems and readers may reduce a message into partial signals.
      </p>

      <div class="scan-grid">
        <div class="scan-card">
          <div class="scan-tag">[Literal Scan]</div>
          <h3>Text Only</h3>
          <p>${h(state.misreadings.literal)}</p>
        </div>

        <div class="scan-card">
          <div class="scan-tag">[Emotional Scan]</div>
          <h3>Tone Loss</h3>
          <p>${h(state.misreadings.emotional)}</p>
        </div>

        <div class="scan-card">
          <div class="scan-tag">[Cultural Scan]</div>
          <h3>Cultural Shift</h3>
          <p>${h(state.misreadings.cultural)}</p>
        </div>

        <div class="scan-card">
          <div class="scan-tag">[Digital Context Scan]</div>
          <h3>Platform Effect</h3>
          <p>${h(state.misreadings.digital)}</p>
        </div>
      </div>

      ${createActionButtons("Back", "View Comparison", "continue-scan")}
    </div>
  `;
}

function renderStep6() {
  const scenario = getScenario();
  const tone = getTone();

  content.innerHTML = `
    <div class="card">
      <div class="kicker">Step 6 / Compare</div>

      <h2>What you meant is not what they received.</h2>

      <p>
        A short message can carry care, pressure, distance or fear. The interface makes that shift visible.
      </p>

      <div class="compare">
        <div class="compare-card meant">
          <h3>What you meant</h3>

          <div class="compare-list">
            <div>
              <strong>Message</strong>
              <span>${h(state.message)}</span>
            </div>

            <div>
              <strong>Inner meaning</strong>
              <span class="impact-text">${h(tone.meant)}</span>
            </div>

            <div>
              <strong>Context</strong>
              <span>${h(scenario.title)}</span>
            </div>

            <div>
              <strong>Intensity</strong>
              <span>${h(intensityMap[state.intensity].title)}</span>
            </div>
          </div>
        </div>

        <div class="compare-arrow">
          <div>
            <span>→</span>
            Context Lost in Transmission
          </div>
        </div>

        <div class="compare-card received">
          <h3>What they received</h3>

          <div class="compare-list">
            <div>
              <strong>Perceived meaning</strong>
              <span class="impact-text">${h(generatePerceivedTone())}</span>
            </div>

            <div>
              <strong>Possible reaction</strong>
              <span>${h(generatePossibleReaction())}</span>
            </div>

            <div>
              <strong>Risk reason</strong>
              <span>${h(generateRiskReason())}</span>
            </div>

            <div>
              <strong>Communication risk</strong>
              <span>${calculatePreRepairRisk()}%</span>
            </div>
          </div>
        </div>
      </div>

      ${createLanguageTransformPanel()}

      ${createActionButtons("Back", "Repair the Misreading", "continue-result")}
    </div>
  `;
}

function renderStep7() {
  const repairPreview = state.repair ? createRepairPreview() : "";

  const demoNote = state.usedDemo ? `
    <div class="score-note">
      <strong>Suggested demo repair:</strong> Choose “Rewrite the Message” to make the short reply warmer.
    </div>
  ` : "";

  content.innerHTML = `
    <div class="card">
      <div class="kicker">Step 7 / Repair</div>

      <h2>How do you respond to the misreading?</h2>

      <p>
        Each repair choice changes the final receipt. There is no perfect option, only different communication consequences.
      </p>

      ${demoNote}

      <div class="option-grid">
        ${createOptionCards(repairOptions, state.repair, "select-repair")}
      </div>

      <div id="repairPreviewSlot">${repairPreview}</div>
      <div id="repairWarning"></div>

      ${createActionButtons("Back", "Generate Receipt", "continue-repair")}
    </div>
  `;
}

function renderStep8() {
  if (!state.receipt.message || !state.receipt.repairedMessage || !state.receipt.scoreBreakdown) {
    createReceipt();
  }

  const trace = getLanguageTrace();

  const traceLines = trace ? `
    ${createReceiptLine("Original Language", trace.original)}
    ${createReceiptLine("Literal Translation", trace.literal)}
    ${createReceiptLine("Cultural Repair", trace.repaired)}
    ${createReceiptLine("Language Note", trace.note)}
  ` : "";

  content.innerHTML = `
    <div class="card">
      <div class="kicker">Step 8 / Receipt</div>

      <h2>Miscommunication Receipt</h2>

      <p>
        A final artifact showing how one short message changed through context, misreading and repair.
      </p>

      <div class="receipt">
        <div class="receipt-header">
          <h3>MISCOMMUNICATION RECEIPT</h3>
          <p>Receipt No. ${h(state.receipt.receiptNumber)}</p>
        </div>

        <div class="receipt-meta">
          <div>
            <strong>Platform</strong>
            <span>${h(state.receipt.platform)}</span>
          </div>

          <div>
            <strong>Timestamp</strong>
            <span>${h(state.receipt.timestamp)}</span>
          </div>

          <div>
            <strong>Lost Cues</strong>
            <span>${h(state.receipt.lostCues)}</span>
          </div>
        </div>

        ${createReceiptLine("Original Message", state.receipt.message)}
        ${traceLines}
        ${createReceiptLine("Repaired Message", state.receipt.repairedMessage)}
        ${createReceiptLine("Context", state.receipt.scenario)}
        ${createReceiptLine("Real Intention", state.receipt.realTone)}
        ${createReceiptLine("Perceived Tone", state.receipt.perceivedTone)}
        ${createReceiptLine("Context Loss", `${state.receipt.contextLoss}%`)}
        ${createReceiptLine("Emotional Cost", state.receipt.emotionalCost)}
        ${createReceiptLine("Repair Method", state.receipt.repairMethod)}
        ${createReceiptLine("Final Result", state.receipt.finalOutcome)}

        <div class="barcode"></div>

        <div class="receipt-note">
          Thank you for using The Miscommunication Machine.<br />
          Meaning may vary depending on reader.
        </div>
      </div>

      ${createContextScoreCard(state.receipt.scoreBreakdown)}
      ${createFeedbackPanel()}
      ${createReceiptActions()}
    </div>
  `;
}

const renderers = {
  1: renderStep1,
  2: renderStep2,
  3: renderStep3,
  4: renderStep4,
  5: renderStep5,
  6: renderStep6,
  7: renderStep7,
  8: renderStep8
};

document.addEventListener("click", (event) => {
  const stepButton = event.target.closest(".step");

  if (stepButton) {
    const step = Number(stepButton.dataset.step);
    if (step <= state.maxStep) {
      showExperience();
      setStep(step);
    }
    return;
  }

  const target = event.target.closest("[data-action]");
  if (!target) return;

  const action = target.dataset.action;

  if (action === "open-about") return openAbout();
  if (action === "close-about") return closeAbout();
  if (action === "open-case-study") return openCaseStudy();
  if (action === "close-case-study") return closeCaseStudy();

  if (action === "enter-experience") {
    showExperience();
    setStep(1);
    return;
  }

  if (action === "back-to-landing") {
    backToLanding();
    return;
  }

  if (action === "start-own") {
    showExperience();
    state.usedDemo = false;
    saveState();
    setStep(2);
    return;
  }

  if (action === "start-demo") {
    showExperience();
    return startDemo();
  }

  if (action === "choose-preset") {
    state.message = target.dataset.message.slice(0, MESSAGE_LIMIT);
    resetFromStep(2);
    saveState();
    updatePresetChoiceUI();
    clearWarning("messageWarning");
    return;
  }

  if (action === "continue-message") return saveMessage();

  if (action === "select-scenario") {
    state.scenario = target.dataset.id;
    resetFromStep(3);
    saveState();
    updateOptionSelection("select-scenario", state.scenario);
    clearWarning("scenarioWarning");
    return;
  }

  if (action === "continue-scenario") return confirmScenario();

  if (action === "select-tone") {
    state.tone = target.dataset.id;
    resetFromStep(4);
    saveState();
    updateOptionSelection("select-tone", state.tone);
    clearWarning("toneWarning");
    return;
  }

  if (action === "continue-tone") return confirmTone();
  if (action === "continue-scan") return setStep(6);
  if (action === "continue-result") return setStep(7);

  if (action === "select-repair") {
    state.repair = target.dataset.id;
    state.repairedMessage = generateRepairedMessage();
    resetFromStep(7);
    saveState();
    updateOptionSelection("select-repair", state.repair);
    clearWarning("repairWarning");

    const repairPreviewSlot = document.getElementById("repairPreviewSlot");
    if (repairPreviewSlot) repairPreviewSlot.innerHTML = createRepairPreview();
    return;
  }

  if (action === "continue-repair") return confirmRepair();
  if (action === "download-receipt") return downloadReceipt();

  if (action === "feedback-clarity") return setFeedback("clarity", target.dataset.value);
  if (action === "feedback-step") return setFeedback("meaningfulStep", target.dataset.value);
  if (action === "previous") return previousStep();
  if (action === "restart") return restart();
});

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape") closeActiveModal();
  if (event.key === "Tab" && activeModal) trapFocus(event);

  const optionCard = event.target.closest(".option-card");
  if (optionCard && (event.key === "Enter" || event.key === " ")) {
    event.preventDefault();
    optionCard.click();
  }
});

document.addEventListener("input", (event) => {
  if (event.target.id === "messageInput") updateMessageInputFeedback(event.target);
  if (event.target.id === "repairedMessageInput") updateRepairedMessage(event.target);

  if (event.target.id === "intensityRange") {
    const value = Number(event.target.value);
    state.intensity = ["low", "medium", "high"][value];

    const intensityText = document.getElementById("intensityText");
    if (intensityText) intensityText.textContent = intensityMap[state.intensity].title;

    resetFromStep(4);
    saveState();
  }
});

function updatePresetChoiceUI() {
  const input = document.getElementById("messageInput");

  if (input) {
    input.value = state.message;
    updateMessageInputFeedback(input);
  }

  document.querySelectorAll('[data-action="choose-preset"]').forEach((chip) => {
    chip.classList.toggle("selected", chip.dataset.message === state.message);
  });
}

function updateOptionSelection(action, selectedId) {
  document.querySelectorAll(`[data-action="${action}"]`).forEach((card) => {
    card.classList.toggle("selected", card.dataset.id === selectedId);
  });
}

function updateMessageInputFeedback(input) {
  const value = input.value.slice(0, MESSAGE_LIMIT);
  const characterCount = document.getElementById("characterCount");
  const preview = document.getElementById("currentMessagePreview");

  if (characterCount) characterCount.textContent = String(value.length);
  if (preview) preview.textContent = value ? `You: ${value}` : "You: Waiting for your message...";
}

function updateRepairedMessage(input) {
  state.repairedMessage = input.value.slice(0, REPAIRED_MESSAGE_LIMIT);
  state.receipt = {};
  saveState();

  const characterCount = document.getElementById("repairedCharacterCount");
  if (characterCount) characterCount.textContent = String(state.repairedMessage.length);
}

function saveMessage() {
  const input = document.getElementById("messageInput");
  const value = input.value.trim().slice(0, MESSAGE_LIMIT);

  if (!value) {
    showWarning("messageWarning", "Please enter or select a message first.");
    return;
  }

  state.message = value;
  resetFromStep(2);
  saveState();
  setStep(3);
}

function confirmScenario() {
  if (!state.scenario) {
    showWarning("scenarioWarning", "Please select a communication context first.");
    return;
  }

  setStep(4);
}

function confirmTone() {
  if (!state.tone) {
    showWarning("toneWarning", "Please select your real intention first.");
    return;
  }

  createMisreadings();
  saveState();
  setStep(5);
}

function confirmRepair() {
  if (!state.repair) {
    showWarning("repairWarning", "Please select a repair method first.");
    return;
  }

  if (!state.repairedMessage.trim()) state.repairedMessage = generateRepairedMessage();

  createReceipt();
  saveState();
  setStep(8);
}

function startDemo() {
  showExperience();

  Object.assign(state, getDefaultState(), {
    step: 2,
    maxStep: 2,
    message: "I'm fine.",
    usedDemo: true
  });

  localStorage.removeItem(STORAGE_KEY);
  saveState();
  render();
}

function restart() {
  Object.assign(state, getDefaultState());
  localStorage.removeItem(STORAGE_KEY);
  showExperience();
  render();
}

function resetFromStep(step) {
  if (step <= 2) {
    state.scenario = "";
    state.tone = "";
    state.intensity = "medium";
    state.repair = "";
    state.repairedMessage = "";
    state.misreadings = {};
    state.receipt = {};
    state.feedback = { clarity: "", meaningfulStep: "" };
    state.maxStep = Math.min(state.maxStep, 2);
  }

  if (step === 3) {
    state.tone = "";
    state.intensity = "medium";
    state.repair = "";
    state.repairedMessage = "";
    state.misreadings = {};
    state.receipt = {};
    state.feedback = { clarity: "", meaningfulStep: "" };
    state.maxStep = Math.min(state.maxStep, 3);
  }

  if (step === 4) {
    state.repair = "";
    state.repairedMessage = "";
    state.misreadings = {};
    state.receipt = {};
    state.feedback = { clarity: "", meaningfulStep: "" };
    state.maxStep = Math.min(state.maxStep, 4);
  }

  if (step === 7) {
    state.receipt = {};
    state.feedback = { clarity: "", meaningfulStep: "" };
    state.maxStep = Math.min(state.maxStep, 7);
  }
}

function createMisreadings() {
  const scenario = getScenario();
  const tone = getTone();
  const intensity = intensityMap[state.intensity];

  if (state.scenario === "translation") {
    state.misreadings = {
      literal: `Message detected: “${state.message}”. The system reads the sentence as text, not as cultural intention.`,
      emotional: `Your intention is “${tone.title}” with ${intensity.title} intensity. In Chinese-English translation, emotional softness may become uncertainty, distance or excessive politeness.`,
      cultural: "Indirect politeness may be read as unclear, hesitant or emotionally distant when moved across Chinese and English communication norms.",
      digital: "The platform removes voice, timing and relationship cues. The translated message may feel more rigid than intended."
    };
    return;
  }

  if (state.scenario === "cantonese") {
    state.misreadings = {
      literal: `Message detected: “${state.message}”. The system treats Mandarin-style wording as directly transferable, but Cantonese communication often carries meaning through rhythm, particles and local expression.`,
      emotional: `Your intention is “${tone.title}” with ${intensity.title} intensity. In Cantonese context, softness, humour or directness may feel different from the original wording.`,
      cultural: "A sentence that feels polite in written Chinese may sound too formal, too distant or not local enough when received in a Cantonese-speaking context.",
      digital: "The platform flattens spoken rhythm, sentence-final particles and relationship cues, so the repaired meaning needs more explicit warmth."
    };
    return;
  }

  state.misreadings = {
    literal: `Message detected: “${state.message}”. The system cannot see facial expression, voice, hesitation or relationship history.`,
    emotional: `Your intention is “${tone.title}” with ${intensity.title} intensity. On screen, this may collapse into distance, pressure or avoidance.`,
    cultural: `In the context of “${scenario.title}”, politeness, directness and silence may be read differently across cultures.`,
    digital: "Risk reason: short text, missing body language and platform pressure. The message may feel colder than intended."
  };
}

function generatePossibleReaction() {
  if (state.scenario === "translation") {
    return "They may understand the words but misread the cultural intention behind the level of politeness, directness or emotional softness.";
  }

  if (state.scenario === "cantonese") {
    return "They may understand the sentence literally but feel that the tone is too formal, too distant or not natural in a Cantonese-speaking context.";
  }

  if (state.scenario === "friend" && state.tone === "tired") {
    return "Your friend may feel pushed away, even though you are only exhausted and still care about them.";
  }

  const map = {
    polite: "They may mistake consideration for distance.",
    anxious: "They may sense uncertainty but not understand the reason.",
    tired: "They may feel rejected even though you are only exhausted.",
    honest: "They may feel criticised even though you are trying to be clear.",
    indirect: "They may miss the real meaning because the message is too softened.",
    formal: "They may feel emotional distance behind the professional tone."
  };

  return map[state.tone] || "They may receive a different emotional meaning.";
}

function generateRiskReason() {
  const scenario = getScenario();
  const tone = getTone();

  if (state.scenario === "translation") {
    return `Chinese-English translation + ${tone.title} tone + cultural assumptions about politeness and directness`;
  }

  if (state.scenario === "cantonese") {
    return `Chinese-Cantonese translation + ${tone.title} tone + Cantonese rhythm, particles and local social cues`;
  }

  if (state.scenario === "friend") {
    return `Emotional closeness + ${tone.title} tone + missing relationship cues`;
  }

  return `${scenario.tag} + ${tone.title} tone + missing non-verbal context`;
}

function generatePerceivedTone() {
  const map = {
    polite: "Distant / over-polite / emotionally far away",
    anxious: "Uncertain / nervous / lacking confidence",
    tired: "Cold / uninterested / emotionally withdrawn",
    honest: "Too direct / critical / rejecting",
    indirect: "Unclear / avoidant / not fully honest",
    formal: "Stiff / official / lacking warmth"
  };

  let result = map[state.tone] || "Different from intended";

  if (state.scenario === "friend" && state.tone === "tired") {
    result = "Cold / distant / secretly upset";
  }

  if (state.scenario === "translation") {
    result += " after translation";
  }

  if (state.scenario === "cantonese") {
    result += " in Cantonese context";
  }

  return result;
}

function calculatePreRepairRisk() {
  const scenario = getScenario();
  const tone = getTone();
  const intensity = intensityMap[state.intensity];

  return clampScore(52 + scenario.risk + tone.risk + intensity.score);
}

function calculateFinalRisk() {
  const repair = getRepair();

  return clampScore(calculatePreRepairRisk() + repair.scoreChange);
}

function createScoreBreakdownObject() {
  const scenario = getScenario();
  const tone = getTone();
  const intensity = intensityMap[state.intensity];
  const repair = getRepair();
  const base = 52;
  const rawScore = base + scenario.risk + tone.risk + intensity.score + repair.scoreChange;

  return {
    base,
    contextRisk: scenario.risk,
    toneRisk: tone.risk,
    intensityRisk: intensity.score,
    repairEffect: repair.scoreChange,
    rawScore,
    finalScore: clampScore(rawScore)
  };
}

function clampScore(score) {
  return Math.max(0, Math.min(100, Math.round(score)));
}

function createLanguageTransformPanel() {
  const trace = getLanguageTrace();

  if (!trace) return "";

  return `
    <div class="language-transform">
      <h3>Language Transform</h3>

      <p>
        Translation changes more than words. It also changes rhythm, politeness, local expression and relationship distance.
      </p>

      <div class="trace-grid">
        <div class="trace-card">
          <strong>Original</strong>
          <span>${h(trace.original)}</span>
          <small>${h(trace.originalNote)}</small>
        </div>

        <div class="trace-arrow">→</div>

        <div class="trace-card red">
          <strong>Literal Transfer</strong>
          <span>${h(trace.literal)}</span>
          <small>${h(trace.literalNote)}</small>
        </div>

        <div class="trace-arrow">→</div>

        <div class="trace-card dark">
          <strong>Cultural Repair</strong>
          <span>${h(trace.repaired)}</span>
          <small>${h(trace.note)}</small>
        </div>
      </div>
    </div>
  `;
}

function getLanguageTrace() {
  const message = state.message.trim();
  const lower = message.toLowerCase();

  if (state.scenario === "translation") {
    if (message.includes("我没事") || message.includes("我沒事")) {
      return {
        original: message,
        originalNote: "Short Chinese reply with hidden emotional context.",
        literal: "I'm fine.",
        literalNote: "The literal English version may sound cold or closed.",
        repaired: "I'm okay. I'm just tired today, not trying to be distant.",
        note: "Adding context restores emotional intention and reduces the chance of misreading."
      };
    }

    if (message.includes("没问题") || message.includes("沒問題") || lower.includes("no worries")) {
      return {
        original: message,
        originalNote: "A polite phrase that may hide uncertainty.",
        literal: "No problem / No worries.",
        literalNote: "The literal version can sound calm, but it may also hide discomfort.",
        repaired: "No worries, I understand. I just want to check one detail to make sure I do it correctly.",
        note: "The repair keeps politeness while making the actual need clearer."
      };
    }

    return {
      original: message,
      originalNote: "Original message before translation.",
      literal: "Literal English translation keeps the words but may flatten the tone.",
      literalNote: "Tone, hesitation and relationship cues are reduced.",
      repaired: "A clearer bilingual repair would add emotional context and explain the intention directly.",
      note: "This path shows how translation can shift politeness, distance and confidence."
    };
  }

  if (state.scenario === "cantonese") {
    if (message.includes("我没事") || message.includes("我沒事") || lower.includes("i'm fine") || lower.includes("im fine")) {
      return {
        original: message,
        originalNote: "A very short reply that can hide tiredness or care.",
        literal: "我冇事。",
        literalNote: "Literal Cantonese is understandable, but still short and emotionally closed.",
        repaired: "我真係冇事呀，只係今日有啲攰，唔係唔想理你。",
        note: "The particle “呀” and the added explanation make the message warmer and less distant in a Hong Kong / Cantonese context."
      };
    }

    if (message.includes("迟点") || message.includes("遲點") || message.includes("迟点再说") || lower.includes("later")) {
      return {
        original: message,
        originalNote: "A delay message that may sound dismissive.",
        literal: "遲啲再講。",
        literalNote: "The literal Cantonese version can sound too abrupt without emotional context.",
        repaired: "我而家有啲攰，遲啲再同你講呀，唔係唔想覆你。",
        note: "The repaired version explains the delay and uses “呀” to soften the ending."
      };
    }

    if (message.includes("没问题") || message.includes("沒問題") || lower.includes("no worries")) {
      return {
        original: message,
        originalNote: "A polite reply that may feel too neutral.",
        literal: "冇問題。",
        literalNote: "Short Cantonese can still feel emotionally flat depending on the relationship.",
        repaired: "冇問題呀，我明白，你慢慢嚟就得。",
        note: "Adding “呀” and a supportive phrase makes the reply more locally natural and warmer."
      };
    }

    return {
      original: message,
      originalNote: "Original wording before Cantonese localisation.",
      literal: "Literal Cantonese version may sound too direct or formal.",
      literalNote: "A direct transfer can miss local rhythm and relationship cues.",
      repaired: "A warmer Cantonese repair would add relationship context, softer rhythm and sentence-final particles.",
      note: "This path shows that Cantonese communication is not only translation, but also tone, rhythm and relationship management."
    };
  }

  return null;
}

function createRepairPreview() {
  const repair = getRepair();
  const characterCount = state.repairedMessage.length;

  return `
    <div class="repair-preview">
      <div class="repair-preview-header">
        <strong>Repair Preview: ${h(repair.title)}</strong>
        <span>${h(repair.result)}</span>
      </div>

      <p>${h(repair.effect)}</p>

      <textarea
        id="repairedMessageInput"
        maxlength="${REPAIRED_MESSAGE_LIMIT}">${h(state.repairedMessage)}</textarea>

      <p class="input-hint">
        <strong id="repairedCharacterCount">${characterCount}</strong> / ${REPAIRED_MESSAGE_LIMIT} characters. You can edit the generated repair before creating the receipt.
      </p>
    </div>
  `;
}

function generateRepairedMessage() {
  const message = state.message.trim();

  if (state.repair === "silent") return "[No reply sent. The misunderstanding remains unresolved.]";

  if (state.scenario === "friend" && state.tone === "tired") {
    if (state.repair === "clarify") {
      return `${message} I want to clarify that I'm not upset with you. I'm just exhausted today.`;
    }

    if (state.repair === "context") {
      return `${message} I'm sorry if that sounded cold. I became quiet because I'm tired, not because I don't care.`;
    }

    if (state.repair === "rewrite") {
      return "I'm okay. I'm just really tired today, not ignoring you or trying to be distant.";
    }
  }

  if (state.scenario === "cantonese") {
    const trace = getLanguageTrace();
    if (trace && state.repair === "rewrite") return trace.repaired;
    if (trace && state.repair === "context") return `${trace.repaired} ${trace.note}`;
  }

  if (state.scenario === "translation") {
    const trace = getLanguageTrace();
    if (trace && state.repair === "rewrite") return trace.repaired;
    if (trace && state.repair === "context") return `${trace.repaired} I am adding this context so the tone is not misunderstood.`;
  }

  if (state.repair === "clarify") {
    return `${message} To clarify, I mean this in a careful and sincere way, not as criticism or distance.`;
  }

  if (state.repair === "context") {
    return `${message} I want to add some context so this does not sound colder or more direct than I intended.`;
  }

  if (state.repair === "rewrite") {
    return rewriteByTone(message);
  }

  return message;
}

function rewriteByTone(message) {
  const map = {
    polite: `${message} I hope this comes across respectfully, and I really appreciate your understanding.`,
    anxious: `${message} I'm asking because I feel unsure and would appreciate a bit of reassurance.`,
    tired: `${message} I'm tired today, so my reply may sound short, but I still care.`,
    honest: `${message} I want to be honest, but I do not mean this in a hurtful way.`,
    indirect: `${message} I realise I may sound indirect, so I want to say my intention more clearly.`,
    formal: `${message} I am writing carefully, but I do not want it to feel emotionally distant.`
  };

  return map[state.tone] || `${message} I want to make my intention clearer.`;
}

function createReceipt() {
  const scenario = getScenario();
  const tone = getTone();
  const repair = getRepair();
  const finalRisk = calculateFinalRisk();

  state.receipt = {
    receiptNumber: createReceiptNumber(),
    timestamp: new Date().toLocaleString("en-GB", {
      year: "numeric",
      month: "short",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit"
    }),
    platform: scenario.platform,
    lostCues: getLostCues(),
    message: state.message,
    repairedMessage: state.repairedMessage || generateRepairedMessage(),
    scenario: scenario.title,
    realTone: `${tone.title} / ${intensityMap[state.intensity].title}`,
    perceivedTone: generatePerceivedTone(),
    contextLoss: finalRisk,
    emotionalCost: getEmotionalCost(finalRisk),
    repairMethod: repair.title,
    finalOutcome: repair.result,
    scoreBreakdown: createScoreBreakdownObject()
  };
}

function createReceiptNumber() {
  const randomPart = Math.floor(1000 + Math.random() * 9000);

  return `MM-${Date.now().toString().slice(-5)}-${randomPart}`;
}

function getLostCues() {
  if (state.scenario === "translation") return "Tone, politeness, cultural intention";
  if (state.scenario === "cantonese") return "Particles, rhythm, local warmth";
  if (state.scenario === "friend") return "Voice, facial expression, relationship reassurance";

  return "Voice, timing, facial expression";
}

function getEmotionalCost(score) {
  if (score >= 80) return "High: the message may create emotional distance or conflict.";
  if (score >= 60) return "Medium-high: the reader may sense pressure, distance or uncertainty.";
  if (score >= 40) return "Medium: some meaning is lost, but repair is possible.";

  return "Low: the repaired message reduces most of the possible misunderstanding.";
}

function createReceiptLine(label, value) {
  return `
    <div class="receipt-line">
      <div class="receipt-label">${h(label)}</div>
      <div class="receipt-value">${h(value)}</div>
    </div>
  `;
}

function createContextScoreCard(breakdown) {
  return `
    <div class="context-score-card">
      <div class="context-score-header">
        <div>
          <h3>Context Loss Score</h3>
          <p>
            A compact design rule showing how context, tone and repair changed the message.
          </p>
        </div>

        <div class="context-score-number">${h(breakdown.finalScore)}%</div>
      </div>

      <div class="context-score-formula" aria-label="Context loss formula">
        <span>${h(breakdown.base)} base risk</span>
        <span>${formatScorePart(breakdown.contextRisk)} context</span>
        <span>${formatScorePart(breakdown.toneRisk)} tone</span>
        <span>${formatScorePart(breakdown.repairEffect)} repair</span>
      </div>

      <div class="context-score-note">
        The score is a design device, not a scientific diagnosis. It makes invisible context loss visible.
      </div>
    </div>
  `;
}

function formatScorePart(value) {
  if (value > 0) return `+${value}`;
  return String(value);
}

function createFeedbackPanel() {
  return `
    <div class="feedback-panel">
      <h3>Prototype Check</h3>

      <div class="feedback-section">
        <strong>Was the communication gap clear?</strong>

        <div class="feedback-options">
          ${createFeedbackChip("feedback-clarity", "clear", "Clear", state.feedback.clarity)}
          ${createFeedbackChip("feedback-clarity", "partly-clear", "Partly clear", state.feedback.clarity)}
          ${createFeedbackChip("feedback-clarity", "unclear", "Unclear", state.feedback.clarity)}
        </div>
      </div>

      <div class="feedback-section">
        <strong>Most meaningful step?</strong>

        <div class="feedback-options">
          ${createFeedbackChip("feedback-step", "system-scan", "Misread", state.feedback.meaningfulStep)}
          ${createFeedbackChip("feedback-step", "meaning-shift", "Compare", state.feedback.meaningfulStep)}
          ${createFeedbackChip("feedback-step", "language-transform", "Language", state.feedback.meaningfulStep)}
          ${createFeedbackChip("feedback-step", "receipt", "Receipt", state.feedback.meaningfulStep)}
        </div>
      </div>

      ${createFeedbackStatus()}
    </div>
  `;
}

function createFeedbackChip(action, value, label, selectedValue) {
  return `
    <button
      class="feedback-chip ${selectedValue === value ? "selected" : ""}"
      data-action="${h(action)}"
      data-value="${h(value)}">
      ${h(label)}
    </button>
  `;
}

function createFeedbackStatus() {
  if (!state.feedback.clarity && !state.feedback.meaningfulStep) return "";

  return `
    <div class="score-note">
      Saved feedback: clarity = ${h(state.feedback.clarity || "not selected")}, meaningful step = ${h(state.feedback.meaningfulStep || "not selected")}.
    </div>
  `;
}

function setFeedback(type, value) {
  state.feedback[type] = value;
  saveState();

  const feedbackPanel = document.querySelector(".feedback-panel");
  if (feedbackPanel) feedbackPanel.outerHTML = createFeedbackPanel();
}

function downloadReceipt() {
  if (!state.receipt.message) createReceipt();

  const breakdown = state.receipt.scoreBreakdown;
  const trace = getLanguageTrace();

  const languageSection = trace ? `
LANGUAGE TRANSFORM
Original: ${trace.original}
Literal: ${trace.literal}
Cultural Repair: ${trace.repaired}
Language Note: ${trace.note}
` : "";

  const text = `
MISCOMMUNICATION RECEIPT
Receipt No. ${state.receipt.receiptNumber}
Timestamp: ${state.receipt.timestamp}
Platform: ${state.receipt.platform}
Lost Cues: ${state.receipt.lostCues}

Original Message: ${state.receipt.message}
${languageSection}
Repaired Message: ${state.receipt.repairedMessage}
Context: ${state.receipt.scenario}
Real Intention: ${state.receipt.realTone}
Perceived Tone: ${state.receipt.perceivedTone}
Context Loss: ${state.receipt.contextLoss}%
Emotional Cost: ${state.receipt.emotionalCost}
Repair Method: ${state.receipt.repairMethod}
Final Result: ${state.receipt.finalOutcome}

CONTEXT LOSS SCORE
Final context loss: ${breakdown.finalScore}%
Formula: ${breakdown.base} base risk ${formatScorePart(breakdown.contextRisk)} context ${formatScorePart(breakdown.toneRisk)} tone ${formatScorePart(breakdown.repairEffect)} repair

USER FEEDBACK
Clarity: ${state.feedback.clarity || "Not selected"}
Most meaningful step: ${state.feedback.meaningfulStep || "Not selected"}

PROJECT NOTE
This receipt is a designed communication artifact. The score is a design device, not a scientific diagnosis.
Meaning may vary depending on reader.
`;

  const blob = new Blob([text.trim()], { type: "text/plain" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");

  link.href = url;
  link.download = "miscommunication-receipt.txt";
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

function getScenario() {
  return scenarios.find((scenario) => scenario.id === state.scenario) || scenarios[0];
}

function getTone() {
  return tones.find((tone) => tone.id === state.tone) || tones[0];
}

function getRepair() {
  return repairOptions.find((option) => option.id === state.repair) || repairOptions[0];
}

function getIntensityIndex() {
  if (state.intensity === "low") return 0;
  if (state.intensity === "medium") return 1;
  return 2;
}

function showWarning(id, message) {
  const element = document.getElementById(id);
  if (!element) return;

  element.innerHTML = `<div class="warning">${h(message)}</div>`;
}

function clearWarning(id) {
  const element = document.getElementById(id);
  if (!element) return;

  element.innerHTML = "";
}

function openAbout() {
  openModal(aboutModal, aboutCard);
}

function closeAbout() {
  closeModal(aboutModal);
}

function openCaseStudy() {
  openModal(caseStudyModal, caseStudyCard);
}

function closeCaseStudy() {
  closeModal(caseStudyModal);
}

function openModal(modal, card) {
  if (!modal) return;

  lastFocusedElement = document.activeElement;
  activeModal = modal;
  modal.classList.remove("hidden");

  if (card) {
    card.setAttribute("tabindex", "-1");
    card.focus();
  }
}

function closeModal(modal) {
  if (!modal || modal.classList.contains("hidden")) return;

  modal.classList.add("hidden");

  if (activeModal === modal) activeModal = null;
  if (lastFocusedElement) lastFocusedElement.focus();
}

function closeActiveModal() {
  if (activeModal === aboutModal) return closeAbout();
  if (activeModal === caseStudyModal) return closeCaseStudy();

  closeAbout();
  closeCaseStudy();
}

function trapFocus(event) {
  if (!activeModal) return;

  const focusableElements = activeModal.querySelectorAll(
    'button, [href], textarea, input, select, [tabindex]:not([tabindex="-1"])'
  );

  if (!focusableElements.length) return;

  const first = focusableElements[0];
  const last = focusableElements[focusableElements.length - 1];

  if (event.shiftKey && document.activeElement === first) {
    event.preventDefault();
    last.focus();
  }

  if (!event.shiftKey && document.activeElement === last) {
    event.preventDefault();
    first.focus();
  }
}

function saveState() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch (error) {
    console.warn("State could not be saved.", error);
  }
}

function loadState() {
  try {
    const savedState = localStorage.getItem(STORAGE_KEY);
    if (!savedState) return;

    const parsedState = JSON.parse(savedState);
    const defaults = getDefaultState();

    Object.assign(state, defaults, parsedState);
    state.feedback = Object.assign({}, defaults.feedback, parsedState.feedback || {});
    state.message = String(state.message || "").slice(0, MESSAGE_LIMIT);
    state.repairedMessage = String(state.repairedMessage || "").slice(0, REPAIRED_MESSAGE_LIMIT);
    state.step = Math.max(1, Math.min(Number(state.step) || 1, 8));
    state.maxStep = Math.max(1, Math.min(Number(state.maxStep) || state.step, 8));

    if (!scenarios.some((scenario) => scenario.id === state.scenario)) state.scenario = "";
    if (!tones.some((tone) => tone.id === state.tone)) state.tone = "";
    if (!repairOptions.some((repair) => repair.id === state.repair)) state.repair = "";
    if (!intensityMap[state.intensity]) state.intensity = "medium";
  } catch (error) {
    console.warn("Saved state could not be loaded.", error);
    localStorage.removeItem(STORAGE_KEY);
  }
}

function h(text) {
  return String(text)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

loadState();
render();