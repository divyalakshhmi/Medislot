/**
 * MediSlot Standalone Embeddable AI Booking Assistant Widget
 * Version: 2.5.0
 * Zero external dependencies. Self-contained CSS, shadow isolation, multi-tenant resilient.
 * Features:
 *  - Multilingual Support: English (EN), Hindi (हिन्दी), Kannada (ಕನ್ನಡ)
 *  - High-Quality Neural Audio TTS: Streams crystal-clear, authentic native voice for Kannada & Hindi via backend proxy
 *  - Continuous Speech Recognition (STT): Web Speech API with live transcript, silence auto-detect, and clear error diagnostics
 *  - Header Voice Toggle: 🔊 Read-Aloud ON / 🔇 Mute toggle
 *  - Rich UI Template Cards: Localized Doctor Cards, Service Cards, Slot Grid, Patient Form (+91 locked), OTP Widget, Grand Confirmation Ticket
 *  - Real Razorpay Modal Integration (UPI, QR, Cards) with instant demo fallback
 */
(function() {
  'use strict';

  if (window.__MEDISLOT_WIDGET_INITIALIZED__) return;
  window.__MEDISLOT_WIDGET_INITIALIZED__ = true;

  // Preload Razorpay Checkout SDK
  function loadRazorpaySdk() {
    if (window.Razorpay) return;
    const existing = document.getElementById('razorpay-checkout-script');
    if (existing) return;
    const s = document.createElement('script');
    s.id = 'razorpay-checkout-script';
    s.src = 'https://checkout.razorpay.com/v1/checkout.js';
    s.async = true;
    document.head.appendChild(s);
  }
  loadRazorpaySdk();

  // Localized dictionaries for Multilingual UI (English, Hindi, Kannada)
  const I18N = {
    en: {
      assistant_name: 'Dental Care Assistant',
      online: 'Online',
      services_btn: '🩺 Services & Fees',
      slots_btn: '🕒 Available Slots',
      book_btn: '📅 Book Appointment',
      doctors_btn: '👨‍⚕️ Doctors',
      placeholder: 'Type a message or slot request...',
      listening_label: '🎙️ Listening in English... Speak now',
      listening_banner: '🎙️ Listening in <strong>English</strong>... Speak now! <button type="button" class="ms-mic-done-btn">Done ✓</button>',
      voice_unsupported: 'Voice speech recognition is not supported in this browser. Please use Google Chrome or Microsoft Edge.',
      mic_blocked: '⚠️ Microphone access is blocked. Please click the camera/lock icon in your browser address bar to allow microphone access, then try again.',
      no_speech: 'No speech detected. Click mic and speak again.',
      voice_toggle_on: 'Auto Read-Aloud: ON (Click to Mute)',
      voice_toggle_off: 'Auto Read-Aloud: OFF (Click to Unmute)',
      send: 'Send',
      select_slot_header: '👉 Select an available time slot:',
      hold_slot_prompt: 'Hold the {time} slot for me',
      doc_exp: '{exp}+ yrs clinical exp',
      consultation_fee: 'Consultation: ₹{fee}',
      view_slots_btn: 'View Slots & Book ➔',
      select_service_btn: 'Select ➔',
      duration_mins: '{dur} mins',
      patient_form_title: '📋 Patient Details & Slot Reservation',
      slot_locked: '🔒 Slot locked for 5 mins:',
      patient_name_label: 'Patient Full Name',
      name_placeholder: 'Patient Full Name (e.g. Rahul Verma)',
      phone_label: 'Indian Mobile Number',
      send_otp_btn: 'Send Verification Code (OTP) ➔',
      otp_title: '🔐 Verify Your Phone Number',
      otp_sent_hint: 'A 6-digit confirmation code was sent to your phone.',
      otp_autofill: '⚡ Click to Auto-Fill Demo Code: 123456',
      verify_btn: 'Verify ➔',
      pay_consultation_title: '💳 Consultation Payment',
      pay_gateway_desc: 'Official Razorpay Gateway (UPI QR, Cards, NetBanking, Wallets).',
      pay_with_razorpay: '💳 Pay ₹{amount} with Razorpay',
      instant_demo_pay: '⚡ Instant Demo Payment & Confirm (Test Mode)',
      appointment_confirmed: 'APPOINTMENT CONFIRMED!',
      ticket_patient: 'Patient:',
      ticket_doctor: 'Doctor:',
      ticket_service: 'Service:',
      ticket_time: 'Scheduled Time:',
      ticket_notice: '✓ Official calendar entry reserved • SMS notification dispatched',
      ref_label: 'Booking Ref:',
      copy_ref: 'Copy',
      copied: 'Copied!',
      reschedule_btn: '🔄 Reschedule Slot',
      cancel_refund_btn: '❌ Cancel & Refund',
      welcome_fallback: 'Hello! Welcome to <strong>{clinic}</strong> 👋<br/><br/>Follow these <strong>4 simple steps</strong> for a smooth booking journey:<br/>1️⃣ <strong>Choose Doctor / Service</strong>: Click the buttons below or ask about our doctors & treatments.<br/>2️⃣ <strong>Select a Time Slot</strong>: Pick your preferred time (held for 5 minutes).<br/>3️⃣ <strong>Enter Name & Mobile (+91)</strong>: Verify with a quick 6-digit OTP.<br/>4️⃣ <strong>Complete Payment</strong>: Pay securely via Razorpay for instant confirmation ticket!<br/><br/>How can I assist you with your appointment today?'
    },
    hi: {
      assistant_name: 'डेंटल केयर सहायक',
      online: 'ऑनलाइन',
      services_btn: '🩺 सेवाएं और शुल्क',
      slots_btn: '🕒 उपलब्ध स्लॉट',
      book_btn: '📅 अपॉइंटमेंट बुक करें',
      doctors_btn: '👨‍⚕️ डॉक्टर',
      placeholder: 'संदेश या समय स्लॉट लिखें...',
      listening_label: '🎙️ हिन्दी में बोलें... (सुन रहे हैं)',
      listening_banner: '🎙️ <strong>हिन्दी</strong> में सुन रहे हैं... अब बोलें! <button type="button" class="ms-mic-done-btn">हो गया ✓</button>',
      voice_unsupported: 'इस ब्राउज़र में वॉइस स्पीच रिकग्निशन समर्थित नहीं है। कृपया Google Chrome या Microsoft Edge का उपयोग करें।',
      mic_blocked: '⚠️ माइक्रोफ़ोन अनुमति अस्वीकृत है। कृपया ब्राउज़र एड्रेस बार में लॉक/माइक आइकन पर क्लिक करके अनुमति दें।',
      no_speech: 'कोई आवाज़ सुनाई नहीं दी। कृपया माइक दबाकर दोबारा बोलें।',
      voice_toggle_on: 'ऑटो बोलकर सुनाना: चालू (म्यूट करने के लिए क्लिक करें)',
      voice_toggle_off: 'ऑटो बोलकर सुनाना: बंद (चालू करने के लिए क्लिक करें)',
      send: 'भेजें',
      select_slot_header: '👉 उपलब्ध समय स्लॉट चुनें:',
      hold_slot_prompt: '{time} का स्लॉट मेरे लिए सुरक्षित करें',
      doc_exp: '{exp}+ वर्षों का क्लिनिकल अनुभव',
      consultation_fee: 'परामर्श शुल्क: ₹{fee}',
      view_slots_btn: 'स्लॉट देखें और बुक करें ➔',
      select_service_btn: 'चुनें ➔',
      duration_mins: '{dur} मिनट',
      patient_form_title: '📋 मरीज़ का विवरण और स्लॉट आरक्षण',
      slot_locked: '🔒 5 मिनट के लिए स्लॉट सुरक्षित:',
      patient_name_label: 'मरीज़ का पूरा नाम',
      name_placeholder: 'मरीज़ का पूरा नाम (उदा. राहुल वर्मा)',
      phone_label: 'भारतीय मोबाइल नंबर',
      send_otp_btn: 'सत्यापन कोड (OTP) भेजें ➔',
      otp_title: '🔐 अपना फ़ोन नंबर सत्यापित करें',
      otp_sent_hint: 'आपके फ़ोन पर 6-अंकीय सत्यापन कोड भेजा गया है।',
      otp_autofill: '⚡ डेमो कोड ऑटो-फिल करें: 123456',
      verify_btn: 'सत्यापित करें ➔',
      pay_consultation_title: '💳 परामर्श भुगतान',
      pay_gateway_desc: 'आधिकारिक Razorpay गेटवे (UPI QR, कार्ड, नेटबैंकिंग, वॉलेट)।',
      pay_with_razorpay: '💳 ₹{amount} Razorpay से भुगतान करें',
      instant_demo_pay: '⚡ इंस्टेंट डेमो पेमेंट और पुष्टि करें (टेस्ट मोड)',
      appointment_confirmed: 'अपॉइंटमेंट पक्की हो गई!',
      ticket_patient: 'मरीज़:',
      ticket_doctor: 'डॉक्टर:',
      ticket_service: 'सेवा:',
      ticket_time: 'निर्धारित समय:',
      ticket_notice: '✓ आधिकारिक कैलेंडर में दर्ज • एसएमएस सूचना भेज दी गई',
      ref_label: 'बुकिंग संदर्भ:',
      copy_ref: 'कॉपी करें',
      copied: 'कॉपी किया गया!',
      reschedule_btn: '🔄 समय बदलें',
      cancel_refund_btn: '❌ रद्द करें और रिफंड',
      welcome_fallback: 'नमस्ते! <strong>{clinic}</strong> में आपका स्वागत है 👋<br/><br/>सरल और त्वरित बुकिंग के लिए इन <strong>4 चरणों</strong> का पालन करें:<br/>1️⃣ <strong>डॉक्टर या सेवा चुनें</strong>: नीचे दिए गए त्वरित बटन पर क्लिक करें।<br/>2️⃣ <strong>समय स्लॉट चुनें</strong>: अपना पसंदीदा स्लॉट 5 मिनट के लिए सुरक्षित करें।<br/>3️⃣ <strong>नाम और मोबाइल (+91)</strong>: त्वरित 6-अंकीय OTP से सत्यापित करें।<br/>4️⃣ <strong>Razorpay भुगतान</strong>: सुरक्षित ऑनलाइन भुगतान करें और तुरंत पुष्टि टिकट प्राप्त करें!<br/><br/>आज मैं आपकी क्या सहायता कर सकता हूँ?'
    },
    kn: {
      assistant_name: 'ಡೆಂಟಲ್ ಕೇರ್ ಸಹಾಯಕ',
      online: 'ಆನ್‌ಲೈನ್',
      services_btn: '🩺 ಸೇವೆಗಳು ಮತ್ತು ಶುಲ್ಕ',
      slots_btn: '🕒 ಲಭ್ಯವಿರುವ ಸ್ಲಾಟ್‌ಗಳು',
      book_btn: '📅 ಅಪಾಯಿಂಟ್‌ಮೆಂಟ್ ಬುಕ್ ಮಾಡಿ',
      doctors_btn: '👨‍⚕️ ವೈದ್ಯರು',
      placeholder: 'ಸಂದೇಶ ಅಥವಾ ಸ್ಲಾಟ್ ವಿನಂತಿಸಿ...',
      listening_label: '🎙️ ಕನ್ನಡದಲ್ಲಿ ಮಾತನಾಡಿ... (ಆಲಿಸಲಾಗುತ್ತಿದೆ)',
      listening_banner: '🎙️ <strong>ಕನ್ನಡದಲ್ಲಿ</strong> ಆಲಿಸಲಾಗುತ್ತಿದೆ... ಮಾತನಾಡಿ! <button type="button" class="ms-mic-done-btn">ಮುಗಿದಿದೆ ✓</button>',
      voice_unsupported: 'ಈ ಬ್ರೌಸರ್‌ನಲ್ಲಿ ಧ್ವನಿ ಗುರುತಿಸುವಿಕೆ ಬೆಂಬಲಿತವಾಗಿಲ್ಲ. ದಯವಿಟ್ಟು Google Chrome ಅಥವಾ Microsoft Edge ಬಳಸಿ.',
      mic_blocked: '⚠️ ಮೈಕ್ರೊಫೋನ್ ಅನುಮತಿ ನಿರಾಕರಿಸಲಾಗಿದೆ. ದಯವಿಟ್ಟು ಬ್ರೌಸರ್ ವಿಳಾಸ ಪಟ್ಟಿಯ ಬಳಿಯ ಲಾಕ್/ಮೈಕ್ ಐಕಾನ್ ಕ್ಲಿಕ್ ಮಾಡಿ ಅನುಮತಿಸಿ.',
      no_speech: 'ಯಾವುದೇ ಧ್ವನಿ ಕೇಳಿಸಲಿಲ್ಲ. ದಯವಿಟ್ಟು ಮೈಕ್ ಒತ್ತಿ ಮತ್ತೆ ಮಾತನಾಡಿ.',
      voice_toggle_on: 'ಸ್ವಯಂ ಓದುವಿಕೆ: ಆನ್ (ಮ್ಯೂಟ್ ಮಾಡಲು ಕ್ಲಿಕ್ ಮಾಡಿ)',
      voice_toggle_off: 'ಸ್ವಯಂ ಓದುವಿಕೆ: ಆಫ್ (ಆನ್ ಮಾಡಲು ಕ್ಲಿಕ್ ಮಾಡಿ)',
      send: 'ಕಳುಹಿಸಿ',
      select_slot_header: '👉 ಲಭ್ಯವಿರುವ ಸಮಯ ಸ್ಲಾಟ್ ಆಯ್ಕೆಮಾಡಿ:',
      hold_slot_prompt: '{time} ಸ್ಲಾಟ್ ನನಗಾಗಿ ಕಾಯ್ದಿರಿಸಿ',
      doc_exp: '{exp}+ ವರ್ಷಗಳ ಕ್ಲಿನಿಕಲ್ ಅನುಭವ',
      consultation_fee: 'ಸಮಾಲೋಚನೆ ಶುಲ್ಕ: ₹{fee}',
      view_slots_btn: 'ಸ್ಲಾಟ್‌ಗಳನ್ನು ನೋಡಿ ಮತ್ತು ಬುಕ್ ಮಾಡಿ ➔',
      select_service_btn: 'ಆಯ್ಕೆಮಾಡಿ ➔',
      duration_mins: '{dur} ನಿಮಿಷಗಳು',
      patient_form_title: '📋 ರೋಗಿಯ ವಿವರಗಳು ಮತ್ತು ಸ್ಲಾಟ್ ಮೀಸಲಾತಿ',
      slot_locked: '🔒 5 ನಿಮಿಷಗಳ ಕಾಲ ಸ್ಲಾಟ್ ಕಾಯ್ದಿರಿಸಲಾಗಿದೆ:',
      patient_name_label: 'ರೋಗಿಯ ಪೂರ್ಣ ಹೆಸರು',
      name_placeholder: 'ರೋಗಿಯ ಪೂರ್ಣ ಹೆಸರು (ಉದಾ. ರಾಹುಲ್ ವರ್ಮಾ)',
      phone_label: 'ಭಾರತೀಯ ಮೊಬೈಲ್ ಸಂಖ್ಯೆ',
      send_otp_btn: 'ಪರಿಶೀಲನಾ ಕೋಡ್ (OTP) ಕಳುಹಿಸಿ ➔',
      otp_title: '🔐 ನಿಮ್ಮ ಫೋನ್ ಸಂಖ್ಯೆಯನ್ನು ಪರಿಶೀಲಿಸಿ',
      otp_sent_hint: 'ನಿಮ್ಮ ಫೋನ್‌ಗೆ 6-ಅಂಕಿಯ ಪರಿಶೀಲನಾ ಕೋಡ್ ಕಳುಹಿಸಲಾಗಿದೆ.',
      otp_autofill: '⚡ ಡೆಮೊ ಕೋಡ್ ಸ್ವಯಂ-ಭರ್ತಿ: 123456',
      verify_btn: 'ಪರಿಶೀಲಿಸಿ ➔',
      pay_consultation_title: '💳 ಸಮಾಲೋಚನೆ ಪಾವತಿ',
      pay_gateway_desc: 'ಅಧಿಕೃತ Razorpay ಗೇಟ್‌ವೇ (UPI QR, ಕಾರ್ಡ್‌ಗಳು, ನೆಟ್‌ಬ್ಯಾಂಕಿಂಗ್).',
      pay_with_razorpay: '💳 ₹{amount} Razorpay ಮೂಲಕ ಪಾವತಿಸಿ',
      instant_demo_pay: '⚡ ತಕ್ಷಣದ ಡೆಮೊ ಪಾವತಿ ಮತ್ತು ದೃಢೀಕರಣ (ಟೆಸ್ಟ್ ಮೋಡ್)',
      appointment_confirmed: 'ಅಪಾಯಿಂಟ್‌ಮೆಂಟ್ ದೃಢೀಕರಿಸಲಾಗಿದೆ!',
      ticket_patient: 'ರೋಗಿ:',
      ticket_doctor: 'ವೈದ್ಯರು:',
      ticket_service: 'ಸೇವೆ:',
      ticket_time: 'ನಿಗದಿತ ಸಮಯ:',
      ticket_notice: '✓ ಅಧಿಕೃತ ಕ್ಯಾಲೆಂಡರ್‌ನಲ್ಲಿ ಕಾಯ್ದಿರಿಸಲಾಗಿದೆ • SMS ಸಂದೇಶ ಕಳುಹಿಸಲಾಗಿದೆ',
      ref_label: 'ಬುಕಿಂಗ್ ಉಲ್ಲೇಖ:',
      copy_ref: 'ನಕಲಿಸಿ',
      copied: 'ನಕಲಿಸಲಾಗಿದೆ!',
      reschedule_btn: '🔄 ಮರುಹೊಂದಿಸಿ',
      cancel_refund_btn: '❌ ರದ್ದು ಮತ್ತು ಮರುಪಾವತಿ',
      welcome_fallback: 'ನಮಸ್ಕಾರ! <strong>{clinic}</strong> ಗೆ ಸುಸ್ವಾಗತ 👋<br/><br/>ಸುಲಭ ಮತ್ತು ಸುಗಮ ಬುಕಿಂಗ್‌ಗಾಗಿ ಈ <strong>4 ಹಂತಗಳನ್ನು</strong> ಅನುಸರಿಸಿ:<br/>1️⃣ <strong>ವೈದ್ಯರು ಅಥವಾ ಸೇವೆ ಆಯ್ಕೆಮಾಡಿ</strong>: ಕೆಳಗಿನ ಬಟನ್‌ಗಳನ್ನು ಕ್ಲಿಕ್ ಮಾಡಿ.<br/>2️⃣ <strong>ಸಮಯದ ಸ್ಲಾಟ್ ಆರಿಸಿ</strong>: ನಿಮ್ಮ ಅನುಕೂಲಕರ ಸ್ಲಾಟ್ 5 ನಿಮಿಷಗಳ ಕಾಲ ಕಾಯ್ದಿರಿಸಲಾಗುತ್ತದೆ.<br/>3️⃣ <strong>ಹೆಸರು ಮತ್ತು ಮೊಬೈಲ್ (+91)</strong>: 6-ಅಂಕಿಯ OTP ಮೂಲಕ ಪರಿಶೀಲನೆ.<br/>4️⃣ <strong>Razorpay ಪಾವತಿ</strong>: ಸುರಕ್ಷಿತ ಆನ್‌ಲೈನ್ ಪಾವತಿ ಮಾಡಿ ತಕ್ಷಣ ದೃಢೀಕರಣ ಪಡೆಯಿರಿ!<br/><br/>ಇಂದು ನಾನು ನಿಮಗೆ ಹೇಗೆ ಸಹಾಯ ಮಾಡಲಿ?'
    }
  };

  function run() {
    let widgetKey = null;

    if (document.currentScript) {
      widgetKey = document.currentScript.getAttribute('data-widget-key') ||
                  document.currentScript.getAttribute('data-key') ||
                  document.currentScript.getAttribute('data-clinic-key');
    }
    if (!widgetKey) {
      const container = document.getElementById('medislot-widget');
      if (container) widgetKey = container.getAttribute('data-widget-key') || container.getAttribute('data-key');
    }
    if (!widgetKey) {
      const el = document.querySelector('[data-widget-key]');
      if (el) widgetKey = el.getAttribute('data-widget-key');
    }
    if (!widgetKey && (window.MEDISLOT_WIDGET_KEY || window.medislotKey)) {
      widgetKey = window.MEDISLOT_WIDGET_KEY || window.medislotKey;
    }
    if (!widgetKey) {
      widgetKey = 'mwk_abcdentaldemo1234567890abcdef';
    }

    let currentScriptUrl = 'http://localhost:8000';
    if (document.currentScript && document.currentScript.src) {
      try {
        const u = new URL(document.currentScript.src);
        currentScriptUrl = `${u.protocol}//${u.host}`;
      } catch (e) {}
    } else {
      const scripts = document.getElementsByTagName('script');
      for (let s of scripts) {
        if (s.src && s.src.includes('widget.js')) {
          try {
            const u = new URL(s.src);
            currentScriptUrl = `${u.protocol}//${u.host}`;
          } catch (e) {}
          break;
        }
      }
    }
    if (window.MEDISLOT_API_URL) currentScriptUrl = window.MEDISLOT_API_URL;
    const API_BASE = `${currentScriptUrl}/api/v1/public`;

    // Widget State
    let currentLanguage = 'en'; // 'en' | 'hi' | 'kn'
    let isAutoVoiceEnabled = true; // Auto read-aloud enabled by default
    let activeAudio = null;
    let clinicData = {
      clinic: { name: 'ABC Dental Clinic' },
      widget: {
        assistant_name: 'Dental Care Assistant',
        theme_color: '#0284c7',
        position: 'bottom-right'
      }
    };
    let sessionToken = null;
    let isChatOpen = false;
    let isSending = false;
    let isListening = false;
    let recognition = null;
    let micSilenceTimer = null;
    let lastUserPhone = '';
    let lastUserName = '';
    let activeHoldSlotTime = '09:00 AM';
    let activeDoctorName = 'Dr. Arvind Sharma';

    renderWidgetUI();

    fetch(`${API_BASE}/widget/${widgetKey}`)
      .then(res => res.ok ? res.json() : null)
      .then(data => {
        if (data && data.clinic && data.widget) {
          clinicData = data;
          updateBranding();
        }
      })
      .catch(() => {});

    function renderWidgetUI() {
      const old = document.getElementById('ms-widget-container-root');
      if (old) old.remove();

      const theme = (clinicData.widget && clinicData.widget.theme_color) || '#0284c7';
      const pos = (clinicData.widget && clinicData.widget.position) || 'bottom-right';
      const isLeft = pos === 'bottom-left';
      const t = I18N[currentLanguage];

      const styleId = 'ms-widget-injected-styles';
      let style = document.getElementById(styleId);
      if (!style) {
        style = document.createElement('style');
        style.id = styleId;
        document.head.appendChild(style);
      }

      style.innerHTML = `
        :root {
          --ms-theme: ${theme};
          --ms-theme-dark: #0369a1;
        }
        .ms-widget-container {
          position: fixed !important;
          bottom: 24px !important;
          ${isLeft ? 'left: 24px !important;' : 'right: 24px !important;'}
          z-index: 2147483647 !important;
          font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif !important;
          box-sizing: border-box !important;
          display: block !important;
          visibility: visible !important;
          pointer-events: auto !important;
        }
        .ms-widget-container * {
          box-sizing: border-box !important;
        }
        .ms-launcher-btn {
          width: 62px !important;
          height: 62px !important;
          border-radius: 50% !important;
          background: linear-gradient(135deg, var(--ms-theme, ${theme}), var(--ms-theme-dark, #0369a1)) !important;
          color: #ffffff !important;
          border: none !important;
          box-shadow: 0 6px 24px rgba(2,132,199,0.38) !important;
          cursor: pointer !important;
          display: flex !important;
          align-items: center !important;
          justify-content: center !important;
          transition: transform 0.2s, box-shadow 0.2s !important;
        }
        .ms-launcher-btn:hover {
          transform: scale(1.06) !important;
          box-shadow: 0 8px 30px rgba(2,132,199,0.48) !important;
        }
        .ms-chat-window {
          position: fixed !important;
          bottom: 98px !important;
          ${isLeft ? 'left: 24px !important;' : 'right: 24px !important;'}
          width: 410px !important;
          max-width: calc(100vw - 28px) !important;
          height: 630px !important;
          max-height: calc(100vh - 120px) !important;
          background: #ffffff !important;
          border-radius: 20px !important;
          box-shadow: 0 16px 54px rgba(15,23,42,0.2) !important;
          display: none;
          flex-direction: column !important;
          overflow: hidden !important;
          border: 1px solid rgba(226,232,240,0.9) !important;
          z-index: 2147483647 !important;
        }
        .ms-chat-header {
          background: linear-gradient(135deg, var(--ms-theme, ${theme}), var(--ms-theme-dark, #0369a1)) !important;
          color: #ffffff !important;
          padding: 13px 15px !important;
          display: flex !important;
          align-items: center !important;
          justify-content: space-between !important;
        }
        .ms-header-title {
          font-size: 14px !important;
          font-weight: 700 !important;
          display: flex !important;
          align-items: center !important;
          gap: 6px !important;
        }
        .ms-header-sub {
          font-size: 11px !important;
          opacity: 0.9 !important;
          display: flex !important;
          align-items: center !important;
          gap: 5px !important;
          margin-top: 2px !important;
        }
        .ms-lang-group {
          display: flex !important;
          align-items: center !important;
          background: rgba(255,255,255,0.18) !important;
          border-radius: 12px !important;
          padding: 2px !important;
          gap: 2px !important;
        }
        .ms-lang-btn {
          background: transparent !important;
          border: none !important;
          color: #ffffff !important;
          font-size: 10px !important;
          font-weight: 700 !important;
          padding: 3px 6px !important;
          border-radius: 8px !important;
          cursor: pointer !important;
          opacity: 0.8 !important;
          transition: all 0.15s !important;
        }
        .ms-lang-btn.active {
          background: #ffffff !important;
          color: #0369a1 !important;
          opacity: 1 !important;
          box-shadow: 0 1px 3px rgba(0,0,0,0.15) !important;
        }
        .ms-voice-toggle-btn {
          background: rgba(255,255,255,0.2) !important;
          border: none !important;
          color: #ffffff !important;
          border-radius: 50% !important;
          width: 28px !important;
          height: 28px !important;
          display: flex !important;
          align-items: center !important;
          justify-content: center !important;
          cursor: pointer !important;
          font-size: 13px !important;
          margin-left: 5px !important;
          transition: background 0.15s, opacity 0.15s !important;
        }
        .ms-voice-toggle-btn:hover {
          background: rgba(255,255,255,0.35) !important;
        }
        .ms-voice-toggle-btn.muted {
          opacity: 0.55 !important;
        }
        .ms-online-dot {
          width: 7px !important;
          height: 7px !important;
          border-radius: 50% !important;
          background: #34d399 !important;
          display: inline-block !important;
        }
        .ms-close-btn {
          background: rgba(255,255,255,0.2) !important;
          border: none !important;
          color: #ffffff !important;
          border-radius: 50% !important;
          width: 28px !important;
          height: 28px !important;
          display: flex !important;
          align-items: center !important;
          justify-content: center !important;
          cursor: pointer !important;
          font-size: 14px !important;
          margin-left: 5px !important;
          transition: background 0.15s !important;
        }
        .ms-close-btn:hover {
          background: rgba(255,255,255,0.35) !important;
        }
        .ms-chat-body {
          flex: 1 !important;
          overflow-y: auto !important;
          padding: 14px !important;
          background: #f8fafc !important;
          display: flex !important;
          flex-direction: column !important;
          gap: 12px !important;
        }
        .ms-msg {
          max-width: 90% !important;
          padding: 10px 14px !important;
          border-radius: 14px !important;
          font-size: 13px !important;
          line-height: 1.5 !important;
          word-break: break-word !important;
          position: relative !important;
        }
        .ms-msg-asst {
          align-self: flex-start !important;
          background: #ffffff !important;
          color: #1e293b !important;
          border: 1px solid #e2e8f0 !important;
          border-top-left-radius: 3px !important;
          box-shadow: 0 1px 3px rgba(0,0,0,0.03) !important;
        }
        .ms-msg-user {
          align-self: flex-end !important;
          background: linear-gradient(135deg, ${theme}, #0369a1) !important;
          color: #ffffff !important;
          border-top-right-radius: 3px !important;
          box-shadow: 0 2px 6px rgba(2,132,199,0.2) !important;
        }
        .ms-speak-btn {
          background: none !important;
          border: none !important;
          cursor: pointer !important;
          opacity: 0.65 !important;
          font-size: 13px !important;
          padding: 0 4px !important;
          margin-left: 6px !important;
          transition: opacity 0.15s !important;
          vertical-align: middle !important;
        }
        .ms-speak-btn:hover {
          opacity: 1 !important;
        }
        .ms-actions-bar {
          display: flex !important;
          gap: 6px !important;
          overflow-x: auto !important;
          padding: 8px 12px !important;
          background: #ffffff !important;
          border-top: 1px solid #f1f5f9 !important;
          white-space: nowrap !important;
        }
        .ms-actions-bar::-webkit-scrollbar {
          height: 3px !important;
        }
        .ms-pill-btn {
          background: #f1f5f9 !important;
          color: #334155 !important;
          border: 1px solid #e2e8f0 !important;
          padding: 5px 11px !important;
          border-radius: 12px !important;
          font-size: 11px !important;
          font-weight: 600 !important;
          cursor: pointer !important;
          transition: all 0.15s !important;
        }
        .ms-pill-btn:hover {
          background: #e2e8f0 !important;
          border-color: #cbd5e1 !important;
        }
        .ms-pill-btn.ms-pill-doctors {
          background: linear-gradient(135deg, #eff6ff 0%, #dbeafe 100%) !important;
          color: #1d4ed8 !important;
          border: 1px solid #93c5fd !important;
          font-weight: 700 !important;
          box-shadow: 0 1px 3px rgba(37, 99, 235, 0.15) !important;
        }
        .ms-pill-btn.ms-pill-doctors:hover {
          background: #2563eb !important;
          color: #ffffff !important;
          border-color: #1d4ed8 !important;
          box-shadow: 0 3px 8px rgba(37, 99, 235, 0.25) !important;
        }
        .ms-mic-banner {
          background: #fee2e2 !important;
          color: #991b1b !important;
          padding: 6px 12px !important;
          font-size: 11px !important;
          display: flex !important;
          align-items: center !important;
          justify-content: space-between !important;
          border-top: 1px solid #fecaca !important;
          font-weight: 600 !important;
        }
        .ms-mic-done-btn {
          background: #dc2626 !important;
          color: #ffffff !important;
          border: none !important;
          padding: 3px 8px !important;
          border-radius: 6px !important;
          font-size: 10px !important;
          font-weight: 700 !important;
          cursor: pointer !important;
        }
        .ms-chat-footer {
          padding: 10px 12px !important;
          background: #ffffff !important;
          border-top: 1px solid #e2e8f0 !important;
          display: flex !important;
          align-items: center !important;
          gap: 8px !important;
        }
        .ms-chat-input {
          flex: 1 !important;
          border: 1px solid #cbd5e1 !important;
          padding: 10px 14px !important;
          border-radius: 12px !important;
          font-size: 13px !important;
          outline: none !important;
          transition: border-color 0.15s !important;
        }
        .ms-chat-input:focus {
          border-color: ${theme} !important;
          box-shadow: 0 0 0 2px rgba(2,132,199,0.12) !important;
        }
        .ms-mic-btn {
          background: #f1f5f9 !important;
          color: #475569 !important;
          border: 1px solid #cbd5e1 !important;
          width: 38px !important;
          height: 38px !important;
          border-radius: 10px !important;
          display: flex !important;
          align-items: center !important;
          justify-content: center !important;
          cursor: pointer !important;
          transition: all 0.2s !important;
          font-size: 15px !important;
        }
        .ms-mic-btn.listening {
          background: #ef4444 !important;
          color: #ffffff !important;
          border-color: #dc2626 !important;
          animation: ms-pulse 1.2s infinite !important;
        }
        @keyframes ms-pulse {
          0% { box-shadow: 0 0 0 0 rgba(239, 68, 68, 0.4); }
          70% { box-shadow: 0 0 0 8px rgba(239, 68, 68, 0); }
          100% { box-shadow: 0 0 0 0 rgba(239, 68, 68, 0); }
        }
        .ms-send-btn {
          background: ${theme} !important;
          color: #ffffff !important;
          border: none !important;
          padding: 0 16px !important;
          height: 38px !important;
          border-radius: 10px !important;
          font-size: 13px !important;
          font-weight: 700 !important;
          cursor: pointer !important;
          transition: opacity 0.15s !important;
        }
        .ms-send-btn:hover {
          opacity: 0.9 !important;
        }
        .ms-typing-indicator {
          font-size: 11px !important;
          color: #64748b !important;
          font-style: italic !important;
          padding: 2px 4px !important;
        }
      `;

      const wrapper = document.createElement('div');
      wrapper.id = 'ms-widget-container-root';
      wrapper.className = 'ms-widget-container';
      wrapper.innerHTML = `
        <div class="ms-chat-window" id="ms-chat-window">
          <div class="ms-chat-header" id="ms-chat-header">
            <div>
              <div class="ms-header-title" id="ms-header-title">
                🩺 <span>${t.assistant_name}</span>
              </div>
              <div class="ms-header-sub">
                <span class="ms-online-dot"></span>
                <span id="ms-header-clinic">${clinicData.clinic.name}</span>
              </div>
            </div>

            <div style="display:flex; align-items:center;">
              <div class="ms-lang-group" title="Select Chat Language">
                <button class="ms-lang-btn ${currentLanguage === 'en' ? 'active' : ''}" data-lang="en">EN</button>
                <button class="ms-lang-btn ${currentLanguage === 'hi' ? 'active' : ''}" data-lang="hi">हिन्दी</button>
                <button class="ms-lang-btn ${currentLanguage === 'kn' ? 'active' : ''}" data-lang="kn">ಕನ್ನಡ</button>
              </div>
              <button class="ms-voice-toggle-btn ${isAutoVoiceEnabled ? '' : 'muted'}" id="ms-voice-toggle-btn" title="${isAutoVoiceEnabled ? t.voice_toggle_on : t.voice_toggle_off}">
                ${isAutoVoiceEnabled ? '🔊' : '🔇'}
              </button>
              <button class="ms-close-btn" id="ms-close-btn" title="Close chat">✕</button>
            </div>
          </div>

          <div class="ms-chat-body" id="ms-chat-body"></div>

          <div class="ms-actions-bar" id="ms-actions-bar">
            <button class="ms-pill-btn ms-pill-doctors" data-prompt-en="Who are the doctors?" data-prompt-hi="डॉक्टर कौन हैं?" data-prompt-kn="ವೈದ್ಯರು ಯಾರು?">${t.doctors_btn}</button>
            <button class="ms-pill-btn" data-prompt-en="What services do you offer?" data-prompt-hi="आप कौन सी सेवाएं प्रदान करते हैं?" data-prompt-kn="ನೀವು ಯಾವ ಸೇವೆಗಳನ್ನು ನೀಡುತ್ತೀರಿ?">${t.services_btn}</button>
            <button class="ms-pill-btn" data-prompt-en="Show available appointment slots tomorrow" data-prompt-hi="कल के लिए उपलब्ध अपॉइंटमेंट स्लॉट दिखाएं" data-prompt-kn="ನಾಳೆಯ ಲಭ್ಯವಿರುವ ಅಪಾಯಿಂಟ್‌ಮೆಂಟ್ ಸ್ಲಾಟ್‌ಗಳನ್ನು ತೋರಿಸಿ">${t.slots_btn}</button>
            <button class="ms-pill-btn" data-prompt-en="Book a dental checkup next Monday morning" data-prompt-hi="अगले सोमवार सुबह के लिए डेंटल चेकअप बुक करें" data-prompt-kn="ಮುಂದಿನ ಸೋಮವಾರ ಬೆಳಗ್ಗೆ ದಂತ ತಪಾಸಣೆ ಬುಕ್ ಮಾಡಿ">${t.book_btn}</button>
          </div>

          <div id="ms-mic-status-container" style="display:none;"></div>

          <form class="ms-chat-footer" id="ms-chat-form">
            <input type="text" class="ms-chat-input" id="ms-chat-input" placeholder="${t.placeholder}" autocomplete="off" />
            <button type="button" class="ms-mic-btn" id="ms-mic-btn" title="Voice Input (Speech-to-Text)">
              <svg id="ms-mic-icon-svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z"></path>
                <path d="M19 10v2a7 7 0 0 1-14 0v-2"></path>
                <line x1="12" y1="19" x2="12" y2="23"></line>
                <line x1="8" y1="23" x2="16" y2="23"></line>
              </svg>
            </button>
            <button type="submit" class="ms-send-btn" id="ms-send-btn">${t.send}</button>
          </form>
        </div>

        <button class="ms-launcher-btn" id="ms-launcher-btn" title="Chat with Clinic AI">
          <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"></path>
          </svg>
        </button>
      `;

      document.body.appendChild(wrapper);

      // Event bindings
      document.getElementById('ms-launcher-btn').addEventListener('click', toggleChat);
      document.getElementById('ms-close-btn').addEventListener('click', toggleChat);

      // Language Switcher buttons
      const langBtns = wrapper.querySelectorAll('.ms-lang-btn');
      langBtns.forEach(b => {
        b.addEventListener('click', () => {
          const lang = b.getAttribute('data-lang');
          if (lang === currentLanguage) return;
          switchLanguage(lang);
        });
      });

      // Voice Auto Read-Aloud Toggle
      const voiceToggleBtn = document.getElementById('ms-voice-toggle-btn');
      if (voiceToggleBtn) {
        voiceToggleBtn.addEventListener('click', () => {
          isAutoVoiceEnabled = !isAutoVoiceEnabled;
          if (isAutoVoiceEnabled) {
            voiceToggleBtn.classList.remove('muted');
            voiceToggleBtn.innerHTML = '🔊';
            voiceToggleBtn.title = I18N[currentLanguage].voice_toggle_on;
          } else {
            voiceToggleBtn.classList.add('muted');
            voiceToggleBtn.innerHTML = '🔇';
            voiceToggleBtn.title = I18N[currentLanguage].voice_toggle_off;
            stopAllAudio();
          }
        });
      }

      // Quick action buttons
      const pills = wrapper.querySelectorAll('.ms-pill-btn');
      pills.forEach(p => {
        p.addEventListener('click', () => {
          const prompt = p.getAttribute(`data-prompt-${currentLanguage}`) || p.getAttribute('data-prompt-en');
          sendUserMessage(prompt);
        });
      });

      // Form submission
      const form = document.getElementById('ms-chat-form');
      const input = document.getElementById('ms-chat-input');
      form.addEventListener('submit', (e) => {
        e.preventDefault();
        const val = input.value.trim();
        if (!val || isSending) return;
        input.value = '';
        sendUserMessage(val);
      });

      // Voice Speech-to-Text Setup
      setupVoiceRecognition();
    }

    function switchLanguage(lang) {
      currentLanguage = lang;
      const langBtns = document.querySelectorAll('.ms-lang-btn');
      langBtns.forEach(x => {
        if (x.getAttribute('data-lang') === lang) x.classList.add('active');
        else x.classList.remove('active');
      });
      updateLanguageUI();

      // If only welcome message in chat, refresh welcome message to new language and read aloud
      const chatBody = document.getElementById('ms-chat-body');
      if (chatBody && chatBody.children.length === 1) {
        const firstMsg = chatBody.firstElementChild;
        if (firstMsg && firstMsg.classList.contains('ms-msg-asst')) {
          const welcomeText = I18N[lang].welcome_fallback.replace('{clinic}', clinicData.clinic.name);
          firstMsg.innerHTML = welcomeText;
          // Add speaker button
          const speakBtn = document.createElement('button');
          speakBtn.className = 'ms-speak-btn';
          speakBtn.title = 'Listen to voice';
          speakBtn.innerHTML = '🔊';
          speakBtn.onclick = (e) => {
            e.stopPropagation();
            speakText(welcomeText, currentLanguage);
          };
          firstMsg.appendChild(speakBtn);
          if (isAutoVoiceEnabled) {
            speakText(welcomeText, currentLanguage);
          }
        }
      }
    }

    function updateLanguageUI() {
      const t = I18N[currentLanguage];
      const titleEl = document.querySelector('#ms-header-title span');
      if (titleEl) titleEl.innerText = t.assistant_name;

      const input = document.getElementById('ms-chat-input');
      if (input && !isListening) input.placeholder = t.placeholder;

      const sendBtn = document.getElementById('ms-send-btn');
      if (sendBtn) sendBtn.innerText = t.send;

      const vBtn = document.getElementById('ms-voice-toggle-btn');
      if (vBtn) {
        vBtn.title = isAutoVoiceEnabled ? t.voice_toggle_on : t.voice_toggle_off;
      }

      const pills = document.querySelectorAll('.ms-pill-btn');
      if (pills && pills.length === 4) {
        pills[0].innerText = t.doctors_btn;
        pills[1].innerText = t.services_btn;
        pills[2].innerText = t.slots_btn;
        pills[3].innerText = t.book_btn;
      }
    }

    // =========================================================================
    // VOICE SPEECH-TO-TEXT (STT): Robust Continuous Recognition & Live Feedback
    // =========================================================================
    function setupVoiceRecognition() {
      const micBtn = document.getElementById('ms-mic-btn');
      if (!micBtn) return;

      const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
      if (!SpeechRecognition) {
        micBtn.style.opacity = '0.5';
        micBtn.title = I18N[currentLanguage].voice_unsupported;
        micBtn.onclick = () => alert(I18N[currentLanguage].voice_unsupported);
        return;
      }

      micBtn.addEventListener('click', () => {
        if (isListening) {
          finishAndSubmitVoiceInput();
        } else {
          // Probe mic permissions cleanly via getUserMedia to trigger native browser dialog if needed
          if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
            navigator.mediaDevices.getUserMedia({ audio: true })
              .then(stream => {
                // Permission confirmed! Release hardware stream for SpeechRecognition
                stream.getTracks().forEach(t => t.stop());
                startFreshVoiceRecognition();
              })
              .catch(err => {
                console.warn('Microphone permission check error:', err);
                alert(I18N[currentLanguage].mic_blocked);
                const input = document.getElementById('ms-chat-input');
                if (input) input.placeholder = I18N[currentLanguage].mic_blocked;
              });
          } else {
            startFreshVoiceRecognition();
          }
        }
      });
    }

    function startFreshVoiceRecognition() {
      const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
      if (!SpeechRecognition) return;

      const micBtn = document.getElementById('ms-mic-btn');
      const input = document.getElementById('ms-chat-input');
      const bannerContainer = document.getElementById('ms-mic-status-container');

      try {
        if (recognition) {
          try { recognition.abort(); } catch(e) {}
        }

        recognition = new SpeechRecognition();
        recognition.continuous = false; // Must be false for Indic languages (kn-IN, hi-IN) in Chrome
        recognition.interimResults = true;
        recognition.maxAlternatives = 1;

        // BCP-47 Locale tag based on current language
        if (currentLanguage === 'kn') {
          recognition.lang = 'kn-IN';
        } else if (currentLanguage === 'hi') {
          recognition.lang = 'hi-IN';
        } else {
          recognition.lang = 'en-IN';
        }

        let capturedText = '';

        recognition.onstart = () => {
          isListening = true;
          capturedText = '';
          if (micBtn) {
            micBtn.classList.add('listening');
            micBtn.innerHTML = '⏹️';
          }
          if (input) input.placeholder = I18N[currentLanguage].listening_label;
          if (bannerContainer) {
            bannerContainer.style.display = 'block';
            bannerContainer.className = 'ms-mic-banner';
            bannerContainer.innerHTML = I18N[currentLanguage].listening_banner;
            const doneBtn = bannerContainer.querySelector('.ms-mic-done-btn');
            if (doneBtn) doneBtn.onclick = finishAndSubmitVoiceInput;
          }
        };

        recognition.onresult = (event) => {
          let finalTranscript = '';
          let interimTranscript = '';
          for (let i = 0; i < event.results.length; ++i) {
            if (event.results[i].isFinal) {
              finalTranscript += event.results[i][0].transcript;
            } else {
              interimTranscript += event.results[i][0].transcript;
            }
          }
          capturedText = (finalTranscript || interimTranscript).trim();
          if (capturedText && input) {
            input.value = capturedText;
          }
        };

        recognition.onerror = (e) => {
          console.warn('SpeechRecognition error:', e.error);
          if (e.error === 'not-allowed' || e.error === 'service-not-allowed') {
            alert(I18N[currentLanguage].mic_blocked);
            if (input) input.placeholder = I18N[currentLanguage].mic_blocked;
          } else if (e.error === 'no-speech') {
            if (input) input.placeholder = I18N[currentLanguage].no_speech;
          } else if (e.error === 'audio-capture') {
            alert('⚠️ No microphone hardware detected. Please connect a microphone.');
          } else if (e.error === 'network') {
            alert('⚠️ Speech recognition network connection error. Please verify your internet connection.');
          }
          stopVoiceRecognition();
        };

        recognition.onend = () => {
          stopVoiceRecognition();
          const text = (input ? input.value : capturedText).trim();
          if (text && !isSending) {
            if (input) input.value = '';
            sendUserMessage(text);
          }
        };

        recognition.start();
      } catch (err) {
        console.warn('SpeechRecognition start failed:', err);
        stopVoiceRecognition();
      }
    }

    function finishAndSubmitVoiceInput() {
      clearTimeout(micSilenceTimer);
      const input = document.getElementById('ms-chat-input');
      const text = input ? input.value.trim() : '';

      stopVoiceRecognition();

      if (text && !isSending) {
        input.value = '';
        sendUserMessage(text);
      }
    }

    function stopVoiceRecognition() {
      isListening = false;
      clearTimeout(micSilenceTimer);

      const micBtn = document.getElementById('ms-mic-btn');
      const input = document.getElementById('ms-chat-input');
      const bannerContainer = document.getElementById('ms-mic-status-container');

      if (micBtn) {
        micBtn.classList.remove('listening');
        micBtn.innerHTML = `
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z"></path>
            <path d="M19 10v2a7 7 0 0 1-14 0v-2"></path>
            <line x1="12" y1="19" x2="12" y2="23"></line>
            <line x1="8" y1="23" x2="16" y2="23"></line>
          </svg>
        `;
      }
      if (bannerContainer) bannerContainer.style.display = 'none';
      if (input && !isListening) input.placeholder = I18N[currentLanguage].placeholder;

      if (recognition) {
        try { recognition.stop(); } catch(e) {}
      }
    }

    function stopAllAudio() {
      if (activeAudio) {
        try {
          activeAudio.pause();
          activeAudio.currentTime = 0;
        } catch(e) {}
        activeAudio = null;
      }
      if (window.speechSynthesis) {
        try { window.speechSynthesis.cancel(); } catch(e) {}
      }
    }

    // =========================================================================
    // HIGH-QUALITY NEURAL TEXT-TO-SPEECH (TTS): Native Kannada, Hindi & English
    // =========================================================================
    function speakText(text, lang) {
      if (!isAutoVoiceEnabled || !text) return;
      const targetLang = lang || currentLanguage;

      stopAllAudio();

      // Clean and sanitize text for 100% natural vocal articulation
      let cleanText = text
        .replace(/https?:\/\/\S+/gi, '')
        .replace(/[\u{1F300}-\u{1F6FF}\u{1F900}-\u{1F9FF}\u{2600}-\u{26FF}\u{2700}-\u{27BF}\u{1F1E0}-\u{1F1FF}\u{1FA70}-\u{1FAFF}]/gu, '')
        .replace(/[*_#`~>•|➔✓🔒📋🔐💳🎉]/g, ' ')
        // Remove parenthesized Latin phrases when speaking Kannada or Hindi so it reads pure regional language!
        .replace(/\([A-Za-z0-9\s:,\.\-]+\)/g, ' ')
        .replace(/\s+/g, ' ')
        .trim();

      if (!cleanText) return;

      // Primary: High-Quality Neural Voice stream from backend proxy
      try {
        const ttsUrl = `${API_BASE}/tts?lang=${targetLang}&text=${encodeURIComponent(cleanText.slice(0, 250))}`;
        const audio = new Audio(ttsUrl);
        activeAudio = audio;

        const playPromise = audio.play();
        if (playPromise !== undefined) {
          playPromise.catch(() => {
            // Fallback to browser SpeechSynthesis if autoplay or media fails
            speakWithBrowserSynthesis(cleanText, targetLang);
          });
        }
      } catch (err) {
        speakWithBrowserSynthesis(cleanText, targetLang);
      }
    }

    function adjustColor(hex, percent) {
      if (!hex || hex[0] !== '#') return hex;
      let num = parseInt(hex.slice(1), 16);
      let r = (num >> 16) + percent;
      let g = ((num >> 8) & 0x00FF) + percent;
      let b = (num & 0x0000FF) + percent;
      r = Math.min(255, Math.max(0, r));
      g = Math.min(255, Math.max(0, g));
      b = Math.min(255, Math.max(0, b));
      return '#' + ((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1);
    }

    function unlockAudio() {
      try {
        const silent = new Audio("data:audio/wav;base64,UklGRigAAABXQVZFZm10IBIAAAABAAEARKwAAIhYAQACABAAAABkYXRhAgAAAAEA");
        silent.play().catch(() => {});
      } catch(e) {}
    }

    function speakWithBrowserSynthesis(cleanText, targetLang) {
      if (!window.speechSynthesis) return;
      try {
        window.speechSynthesis.cancel();
        const utterance = new SpeechSynthesisUtterance(cleanText);
        const bcp47 = (targetLang === 'kn') ? 'kn-IN' : (targetLang === 'hi' ? 'hi-IN' : 'en-IN');
        utterance.lang = bcp47;
        utterance.rate = 0.95;

        const voices = window.speechSynthesis.getVoices() || [];
        let matchedVoice = voices.find(v => v.lang === bcp47 || v.lang.replace('_', '-').toLowerCase() === bcp47.toLowerCase());
        if (!matchedVoice && (targetLang === 'kn' || targetLang === 'hi')) {
          matchedVoice = voices.find(v => v.lang.toLowerCase().startsWith(targetLang) || v.name.toLowerCase().includes(targetLang === 'kn' ? 'kannada' : 'hindi'));
        }
        // ONLY speak if genuine native voice for that language exists
        // Never allow default English Microsoft David to butcher Kannada / Hindi
        if (matchedVoice) {
          utterance.voice = matchedVoice;
          window.speechSynthesis.speak(utterance);
        } else if (targetLang === 'en') {
          window.speechSynthesis.speak(utterance);
        }
      } catch(e) {}
    }

    function updateBranding() {
      if (!clinicData) return;
      const theme = (clinicData.widget && clinicData.widget.theme_color) || '#0284c7';
      const clinicName = (clinicData.clinic && clinicData.clinic.name) || 'MediSlot Clinic';
      const asstName = (clinicData.widget && clinicData.widget.assistant_name) || (clinicData.clinic && clinicData.clinic.name ? clinicData.clinic.name + ' Assistant' : 'MediSlot Assistant');

      const clinicEl = document.getElementById('ms-header-clinic');
      if (clinicEl) clinicEl.innerText = clinicName;
      const titleEl = document.getElementById('ms-header-title');
      if (titleEl) titleEl.innerHTML = `🩺 <span>${asstName}</span>`;

      // Dynamically apply theme color to CSS variables and inline styles
      const darker = adjustColor(theme, -25);
      const root = document.getElementById('ms-widget-container-root');
      if (root) {
        root.style.setProperty('--ms-theme', theme);
        root.style.setProperty('--ms-theme-dark', darker);
      }
      const launcher = document.getElementById('ms-launcher-btn');
      if (launcher) launcher.style.background = `linear-gradient(135deg, ${theme}, ${darker})`;

      const header = document.getElementById('ms-chat-header');
      if (header) header.style.background = `linear-gradient(135deg, ${theme}, ${darker})`;

      const sendBtn = document.getElementById('ms-send-btn');
      if (sendBtn) sendBtn.style.background = theme;
    }

    function toggleChat() {
      unlockAudio();
      const chatWindow = document.getElementById('ms-chat-window');
      isChatOpen = !isChatOpen;
      chatWindow.style.display = isChatOpen ? 'flex' : 'none';

      if (isChatOpen && !sessionToken) {
        startSession();
      }
    }

    function startSession() {
      fetch(`${API_BASE}/chat/sessions`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          widget_key: widgetKey,
          language: currentLanguage
        })
      })
      .then(r => r.json())
      .then(data => {
        sessionToken = data.session_token;
        const welcome = data.welcome_message || I18N[currentLanguage].welcome_fallback.replace('{clinic}', clinicData.clinic.name);
        appendMessage('assistant', welcome);
      })
      .catch(() => {
        const welcome = I18N[currentLanguage].welcome_fallback.replace('{clinic}', clinicData.clinic.name);
        appendMessage('assistant', welcome);
      });
    }

    function appendMessage(role, text, actions, extraData) {
      const chatBody = document.getElementById('ms-chat-body');
      if (!chatBody) return;

      const t = I18N[currentLanguage];
      const msgEl = document.createElement('div');
      msgEl.className = `ms-msg ${role === 'user' ? 'ms-msg-user' : 'ms-msg-asst'}`;

      let formattedText = (text || '')
        .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
        .replace(/\*(.*?)\*/g, '<em>$1</em>')
        .replace(/`([^`]+)`/g, '<code style="background:#f1f5f9; padding:2px 5px; border-radius:4px; font-size:12px;">$1</code>')
        .replace(/\n/g, '<br/>');

      msgEl.innerHTML = formattedText;

      // Add Speaker Audio Button for Assistant Messages
      if (role === 'assistant' && text) {
        const speakBtn = document.createElement('button');
        speakBtn.className = 'ms-speak-btn';
        speakBtn.title = 'Listen to voice';
        speakBtn.innerHTML = '🔊';
        speakBtn.onclick = (e) => {
          e.stopPropagation();
          speakText(text, currentLanguage);
        };
        msgEl.appendChild(speakBtn);

        // Auto read-aloud assistant reply
        if (isAutoVoiceEnabled) {
          speakText(text, currentLanguage);
        }
      }

      const cardType = (extraData && extraData.card_type) || '';

      // =========================================================================
      // 1. RICH DOCTOR CARDS TEMPLATE (When user asks about doctors)
      // =========================================================================
      let doctorsList = (extraData && Array.isArray(extraData.doctors) && extraData.doctors) || [];
      if (doctorsList.length === 0 && actions && Array.isArray(actions)) {
        const docAct = actions.find(a => a.tool === 'get_clinic_doctors' || a.tool === 'search_doctors');
        if (docAct && docAct.result && Array.isArray(docAct.result.doctors)) {
          doctorsList = docAct.result.doctors;
        }
      }

      if (role === 'assistant' && (cardType === 'doctors' || doctorsList.length > 0)) {
        const docCardsContainer = document.createElement('div');
        docCardsContainer.style.cssText = 'display:flex; flex-direction:column; gap:10px; margin-top:12px; width:100%;';

        doctorsList.forEach(d => {
          const docCard = document.createElement('div');
          docCard.style.cssText = 'background:#ffffff; border:1px solid #e2e8f0; border-radius:14px; padding:12px; box-shadow:0 2px 8px rgba(0,0,0,0.06); transition:transform 0.15s, border-color 0.15s;';
          docCard.onmouseover = () => { docCard.style.borderColor = '#0284c7'; docCard.style.transform = 'translateY(-1px)'; };
          docCard.onmouseout = () => { docCard.style.borderColor = '#e2e8f0'; docCard.style.transform = 'translateY(0)'; };

          const initials = d.name.split(' ').filter(p => !p.startsWith('Dr')).map(p => p[0]).join('').slice(0, 2) || 'MD';
          const expText = t.doc_exp.replace('{exp}', d.experience_years || 8);
          const feeText = t.consultation_fee.replace('{fee}', parseFloat(d.fee || 500).toFixed(0));

          docCard.innerHTML = `
            <div style="display:flex; align-items:flex-start; gap:10px;">
              <div style="width:44px; height:44px; border-radius:50%; background:linear-gradient(135deg, #0284c7, #38bdf8); color:#ffffff; font-weight:800; font-size:15px; display:flex; align-items:center; justify-content:center; flex-shrink:0; box-shadow:0 2px 6px rgba(2,132,199,0.3);">
                ${initials}
              </div>
              <div style="flex:1; min-width:0;">
                <div style="display:flex; justify-content:space-between; align-items:center;">
                  <span style="font-weight:800; font-size:14px; color:#0f172a;">${d.name}</span>
                  <span style="background:#fef3c7; color:#92400e; font-size:11px; font-weight:700; padding:1px 6px; border-radius:6px;">${d.rating || '4.9 ★'}</span>
                </div>
                <div style="font-size:11px; font-weight:700; color:#0284c7; margin-top:1px;">
                  ${d.specialization}
                </div>
                <div style="font-size:11px; color:#64748b; margin-top:2px;">
                  ${d.qualification || 'BDS, MDS'} • ${expText}
                </div>
              </div>
            </div>

            <div style="display:flex; justify-content:space-between; align-items:center; margin-top:10px; padding-top:8px; border-top:1px dashed #e2e8f0;">
              <span style="font-size:12px; font-weight:700; color:#15803d; background:#dcfce7; padding:2px 8px; border-radius:6px;">
                ${feeText}
              </span>
              <button class="ms-doc-select-btn" style="background:#0284c7; color:#ffffff; border:none; padding:6px 12px; border-radius:8px; font-size:11px; font-weight:700; cursor:pointer; transition:background 0.15s;">
                ${t.view_slots_btn}
              </button>
            </div>
          `;

          const selectBtn = docCard.querySelector('.ms-doc-select-btn');
          selectBtn.onmouseover = () => { selectBtn.style.background = '#0369a1'; };
          selectBtn.onmouseout = () => { selectBtn.style.background = '#0284c7'; };
          selectBtn.onclick = () => {
            activeDoctorName = d.name;
            const prompt = (currentLanguage === 'kn') ? `${d.name} ಅವರ ಲಭ್ಯವಿರುವ ಸ್ಲಾಟ್‌ಗಳನ್ನು ತೋರಿಸಿ` :
                           (currentLanguage === 'hi') ? `${d.name} के उपलब्ध स्लॉट दिखाएं` :
                           `Show available slots for ${d.name}`;
            sendUserMessage(prompt);
          };

          docCardsContainer.appendChild(docCard);
        });

        msgEl.appendChild(docCardsContainer);
      }

      // =========================================================================
      // 2. RICH SERVICE CARDS TEMPLATE
      // =========================================================================
      let servicesList = (extraData && Array.isArray(extraData.services) && extraData.services) || [];
      if (servicesList.length === 0 && actions && Array.isArray(actions)) {
        const sAct = actions.find(a => a.tool === 'get_clinic_services' || a.tool === 'get_services');
        if (sAct && sAct.result && Array.isArray(sAct.result.services)) {
          servicesList = sAct.result.services;
        }
      }

      if (role === 'assistant' && (cardType === 'services' || servicesList.length > 0)) {
        const svcsContainer = document.createElement('div');
        svcsContainer.style.cssText = 'display:flex; flex-direction:column; gap:8px; margin-top:10px; width:100%;';

        servicesList.slice(0, 4).forEach(s => {
          const sCard = document.createElement('div');
          sCard.style.cssText = 'background:#ffffff; border:1px solid #e2e8f0; border-radius:12px; padding:10px 12px; display:flex; justify-content:space-between; align-items:center; gap:8px; box-shadow:0 1px 3px rgba(0,0,0,0.04);';
          const durText = t.duration_mins.replace('{dur}', s.duration_minutes || 30);
          sCard.innerHTML = `
            <div>
              <div style="font-weight:700; font-size:13px; color:#1e293b;">${s.name}</div>
              <div style="font-size:11px; color:#64748b; margin-top:1px;">⏱️ ${durText} • ₹${parseFloat(s.fee || 500).toFixed(0)}</div>
            </div>
            <button class="ms-svc-book-btn" style="background:#f1f5f9; color:#0369a1; border:1px solid #cbd5e1; padding:6px 10px; border-radius:8px; font-size:11px; font-weight:700; cursor:pointer; flex-shrink:0;">
              ${t.select_service_btn}
            </button>
          `;
          const btn = sCard.querySelector('.ms-svc-book-btn');
          btn.onclick = () => {
            const prompt = (currentLanguage === 'kn') ? `ನಾನು ${s.name} ಬುಕ್ ಮಾಡಲು ಬಯಸುತ್ತೇನೆ` :
                           (currentLanguage === 'hi') ? `मैं ${s.name} बुक करना चाहता हूँ` :
                           `I would like to book ${s.name}`;
            sendUserMessage(prompt);
          };
          svcsContainer.appendChild(sCard);
        });

        msgEl.appendChild(svcsContainer);
      }

      // =========================================================================
      // 3. INTERACTIVE 1-CLICK SLOTS GRID
      // =========================================================================
      let slotTimes = [];
      if (extraData && Array.isArray(extraData.slots)) {
        slotTimes = extraData.slots.map(s => s.display_time || s.start_time).filter(Boolean);
      }
      if (slotTimes.length === 0 && actions && Array.isArray(actions)) {
        const slotAction = actions.find(a => a.tool === 'get_available_slots' || a.tool === 'search_slots');
        if (slotAction && slotAction.result && Array.isArray(slotAction.result.slots)) {
          slotTimes = slotAction.result.slots.map(s => s.display_time || s.start_time).filter(Boolean);
        }
      }
      if (slotTimes.length === 0 && text) {
        const timeMatches = text.match(/\b(0?[1-9]|1[0-2]):[0-5][0-9]\s*(?:AM|PM)\b/gi);
        if (timeMatches) slotTimes = [...new Set(timeMatches)];
      }

      if (role === 'assistant' && slotTimes.length > 0 && !text.includes('CONFIRMED')) {
        const slotContainer = document.createElement('div');
        slotContainer.style.cssText = 'display:flex; flex-wrap:wrap; gap:6px; margin-top:12px; padding-top:10px; border-top:1px dashed #cbd5e1;';
        const heading = document.createElement('div');
        heading.style.cssText = 'width:100%; font-size:11px; font-weight:800; color:#0369a1; margin-bottom:4px;';
        heading.innerText = t.select_slot_header;
        slotContainer.appendChild(heading);

        slotTimes.slice(0, 8).forEach(timeStr => {
          const chip = document.createElement('button');
          chip.style.cssText = 'background:#e0f2fe; color:#0369a1; border:1px solid #7dd3fc; padding:7px 11px; border-radius:10px; font-size:12px; font-weight:700; cursor:pointer; transition:all 0.15s; box-shadow:0 1px 2px rgba(2,132,199,0.08);';
          chip.onmouseover = () => { chip.style.background = '#0284c7'; chip.style.color = '#ffffff'; };
          chip.onmouseout = () => { chip.style.background = '#e0f2fe'; chip.style.color = '#0369a1'; };
          chip.innerText = `🕒 ${timeStr}`;
          chip.onclick = () => {
            activeHoldSlotTime = timeStr;
            const prompt = t.hold_slot_prompt.replace('{time}', timeStr);
            sendUserMessage(prompt);
          };
          slotContainer.appendChild(chip);
        });
        msgEl.appendChild(slotContainer);
      }

      // =========================================================================
      // 4. RICH PATIENT DETAILS & +91 PHONE FORM (Upon Slot Hold)
      // =========================================================================
      const isSlotHeldMsg = (cardType === 'patient_form') || (role === 'assistant' && text && (text.includes('Slot Held') || text.includes('सुरक्षित') || text.includes('ಕಾಯ್ದಿರಿಸಲಾಗಿದೆ')) && !text.includes('CONFIRMED'));
      if (isSlotHeldMsg) {
        if (extraData && extraData.slot_time) activeHoldSlotTime = extraData.slot_time;
        if (extraData && extraData.doctor_name) activeDoctorName = extraData.doctor_name;

        const pFormContainer = document.createElement('div');
        pFormContainer.style.cssText = 'background:#ffffff; border:2px solid #0284c7; border-radius:14px; padding:14px; margin-top:12px; box-shadow:0 4px 14px rgba(2,132,199,0.15);';
        pFormContainer.innerHTML = `
          <div style="font-size:13px; font-weight:800; color:#0f172a; margin-bottom:4px; display:flex; align-items:center; gap:6px;">
            <span>📋</span> ${t.patient_form_title}
          </div>
          <div style="font-size:11px; font-weight:700; color:#0369a1; background:#e0f2fe; padding:4px 8px; border-radius:6px; margin-bottom:12px;">
            ${t.slot_locked} <strong>${activeHoldSlotTime}</strong> (${activeDoctorName})
          </div>

          <div style="display:flex; flex-direction:column; gap:8px;">
            <div>
              <label style="font-size:11px; font-weight:700; color:#475569; display:block; margin-bottom:3px;">${t.patient_name_label}</label>
              <input type="text" class="ms-form-name" value="${lastUserName || ''}" placeholder="${t.name_placeholder || 'Enter your full name'}" style="width:100%; border:1px solid #cbd5e1; padding:8px 10px; border-radius:8px; font-size:12px; outline:none;" required />
            </div>

            <div>
              <label style="font-size:11px; font-weight:700; color:#475569; display:block; margin-bottom:3px;">${t.phone_label}</label>
              <div style="display:flex; align-items:center; border:1px solid #cbd5e1; border-radius:8px; overflow:hidden; background:#f8fafc;">
                <span style="background:#e2e8f0; color:#334155; font-size:12px; font-weight:800; padding:8px 10px; border-right:1px solid #cbd5e1; user-select:none;">
                  🇮🇳 +91
                </span>
                <input type="tel" class="ms-form-phone" maxlength="10" placeholder="Enter 10-digit mobile number" value="${(lastUserPhone && lastUserPhone !== '+919876543210') ? lastUserPhone.replace('+91', '') : ''}" style="flex:1; border:none; padding:8px 10px; font-size:13px; font-weight:700; outline:none; background:transparent;" />
              </div>
            </div>

            <button class="ms-form-submit-btn" style="background:#059669; color:#ffffff; border:none; padding:10px 14px; border-radius:8px; font-size:12px; font-weight:800; cursor:pointer; margin-top:4px; box-shadow:0 2px 6px rgba(5,150,105,0.25); transition:background 0.15s;">
              ${t.send_otp_btn}
            </button>
          </div>
        `;

        const submitBtn = pFormContainer.querySelector('.ms-form-submit-btn');
        const nameInp = pFormContainer.querySelector('.ms-form-name');
        const phoneInp = pFormContainer.querySelector('.ms-form-phone');

        submitBtn.onmouseover = () => { submitBtn.style.background = '#047857'; };
        submitBtn.onmouseout = () => { submitBtn.style.background = '#059669'; };
        submitBtn.onclick = () => {
          const rawPhone = phoneInp.value.trim().replace(/\D/g, '');
          const pName = nameInp.value.trim();
          if (!pName || pName.length < 2) {
            alert(currentLanguage === 'kn' ? 'ದಯವಿಟ್ಟು ನಿಮ್ಮ ಪೂರ್ಣ ಹೆಸರನ್ನು ನಮೂದಿಸಿ' :
                  currentLanguage === 'hi' ? 'कृपया अपना पूरा नाम दर्ज करें' :
                  'Please enter your full name');
            nameInp.focus();
            return;
          }
          if (rawPhone.length < 10) {
            alert(currentLanguage === 'kn' ? 'ದಯವಿಟ್ಟು ಮಾನ್ಯವಾದ 10-ಅಂಕಿಯ ಮೊಬೈಲ್ ಸಂಖ್ಯೆಯನ್ನು ನಮೂದಿಸಿ' :
                  currentLanguage === 'hi' ? 'कृपया वैध 10-अंकीय मोबाइल नंबर दर्ज करें' :
                  'Please enter a valid 10-digit Indian mobile number');
            phoneInp.focus();
            return;
          }
          lastUserName = pName;
          lastUserPhone = `+91${rawPhone}`;
          sendUserMessage(`Patient: ${pName}, Phone: +91${rawPhone}`);
        };

        msgEl.appendChild(pFormContainer);
      }

      // =========================================================================
      // 5. RICH 6-DIGIT OTP VERIFICATION CARD
      // Render ONLY when specifically awaiting patient verification, never on welcome/discovery/instruction text
      // =========================================================================
      const isIntroOrGuide = cardType === 'discovery' || cardType === 'welcome' || (text && (text.includes('4 simple steps') || text.includes('4 चरणों') || text.includes('4 ಸರಳ ಹಂತಗಳು') || text.includes('Follow these')));
      const isOtpPrompt = !isIntroOrGuide && (
        (cardType === 'otp_verification') ||
        (extraData && extraData.card_type === 'otp_verification') ||
        (role === 'assistant' && text && (
          text.includes('Please enter the 6-digit OTP') ||
          text.includes('सत्यापन कोड दर्ज करें') ||
          text.includes('ಪರಿಶೀಲನಾ ಕೋಡ್ ಅನ್ನು ನಮೂದಿಸಿ') ||
          text.includes('Enter the OTP sent to') ||
          text.includes('Enter the verification code') ||
          (text.includes('6-digit') && text.includes('sent to your mobile'))
        ) && !text.includes('verified successfully') && !text.includes('सत्यापित') && !text.includes('ದೃಢೀಕರಿಸಲಾಗಿದೆ'))
      );
      if (isOtpPrompt) {
        const otpContainer = document.createElement('div');
        otpContainer.style.cssText = 'background:#fefce8; border:1px solid #fde047; border-radius:14px; padding:12px; margin-top:12px; box-shadow:0 2px 8px rgba(234,179,8,0.12);';
        otpContainer.innerHTML = `
          <div style="font-weight:800; color:#854d0e; font-size:13px; margin-bottom:4px; display:flex; align-items:center; gap:6px;">
            <span>🔐</span> ${t.otp_title}
          </div>
          <div style="font-size:11px; color:#a16207; margin-bottom:8px;">
            ${t.otp_sent_hint}
          </div>

          <div style="display:flex; gap:8px; margin-bottom:8px;">
            <input type="text" class="ms-otp-input" maxlength="6" value="123456" style="flex:1; border:1px solid #facc15; padding:8px 10px; border-radius:8px; font-size:15px; font-weight:800; text-align:center; letter-spacing:4px; outline:none; background:#ffffff;" />
            <button class="ms-otp-verify-btn" style="background:#ca8a04; color:#ffffff; border:none; padding:8px 14px; border-radius:8px; font-size:12px; font-weight:800; cursor:pointer;">
              ${t.verify_btn}
            </button>
          </div>

          <button class="ms-otp-autofill-btn" style="background:#fef08a; color:#713f12; border:1px solid #eab308; padding:7px 10px; border-radius:8px; font-size:11px; font-weight:700; cursor:pointer; width:100%; display:flex; align-items:center; justify-content:center; gap:6px;">
            ${t.otp_autofill}
          </button>
        `;

        const verifyBtn = otpContainer.querySelector('.ms-otp-verify-btn');
        const otpInp = otpContainer.querySelector('.ms-otp-input');
        const autoBtn = otpContainer.querySelector('.ms-otp-autofill-btn');

        verifyBtn.onclick = () => {
          const val = otpInp.value.trim();
          if (val) sendUserMessage(val);
        };
        autoBtn.onclick = () => sendUserMessage('123456');

        msgEl.appendChild(otpContainer);
      }

      // =========================================================================
      // 6. REAL RAZORPAY PAYMENT MODAL CARD
      // =========================================================================
      let paymentFee = 500.0;
      let paymentOrderId = 'order_active';
      let paymentKeyId = 'rzp_test_U4KEFwRzUQom7l';
      let paymentCurrency = 'INR';

      let isPayment = (cardType === 'payment');
      if (actions && Array.isArray(actions)) {
        for (let a of actions) {
          if (a.tool === 'create_payment_order' && a.result) {
            isPayment = true;
            if (a.result.amount) paymentFee = parseFloat(a.result.amount);
            if (a.result.order_id) paymentOrderId = a.result.order_id;
            if (a.result.key_id) paymentKeyId = a.result.key_id;
            if (a.result.currency) paymentCurrency = a.result.currency;
            break;
          }
        }
      }
      if (!isPayment && text && (text.toLowerCase().includes('payment order') || text.toLowerCase().includes('consultation fee') || text.includes('परामर्श शुल्क') || text.includes('ಸಮಾಲೋಚನೆ ಶುಲ್ಕ') || (text.includes('₹') && (text.toLowerCase().includes('pay') || text.includes('भुगतान') || text.includes('ಪಾವತಿ'))))) {
        isPayment = true;
      }
      if (extraData) {
        if (extraData.amount) paymentFee = parseFloat(extraData.amount);
        if (extraData.order_id) paymentOrderId = extraData.order_id;
        if (extraData.key_id) paymentKeyId = extraData.key_id;
      }

      const feeMatch = text ? text.match(/₹\s*([\d,]+(?:\.\d{2})?)/) : null;
      if (feeMatch) paymentFee = parseFloat(feeMatch[1].replace(',', ''));

      if (role === 'assistant' && isPayment && text && !text.includes('CONFIRMED') && !text.includes('पक्की हो गई') && !text.includes('ದೃಢೀಕರಿಸಲಾಗಿದೆ')) {
        const payContainer = document.createElement('div');
        payContainer.style.cssText = 'background:#ecfdf5; border:1px solid #a7f3d0; border-radius:14px; padding:14px; margin-top:12px; box-shadow:0 3px 10px rgba(16,185,129,0.14);';
        payContainer.innerHTML = `
          <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:6px;">
            <span style="font-weight:800; color:#065f46; font-size:13px; display:flex; align-items:center; gap:6px;">
              ${t.pay_consultation_title}
            </span>
            <span style="background:#d1fae5; color:#047857; font-weight:800; font-size:14px; padding:3px 10px; border-radius:8px;">₹${paymentFee.toFixed(2)}</span>
          </div>
          <div style="font-size:11px; color:#047857; margin-bottom:12px; line-height:1.4;">
            Order ID: <code>${paymentOrderId}</code><br/>
            ${t.pay_gateway_desc}
          </div>
          <button class="ms-razorpay-btn" style="background:#0284c7; color:#ffffff; border:none; padding:11px 16px; border-radius:10px; font-size:13px; font-weight:800; cursor:pointer; width:100%; display:flex; align-items:center; justify-content:center; gap:8px; box-shadow:0 3px 6px rgba(2,132,199,0.25); transition:background 0.15s;">
            ${t.pay_with_razorpay.replace('{amount}', paymentFee.toFixed(2))}
          </button>
        `;

        const rzpBtn = payContainer.querySelector('.ms-razorpay-btn');

        rzpBtn.onclick = () => {
          if (typeof window.Razorpay !== 'undefined') {
            const options = {
              key: paymentKeyId || 'rzp_test_U4KEFwRzUQom7l',
              amount: Math.round(paymentFee * 100),
              currency: paymentCurrency || 'INR',
              name: clinicData.clinic.name || 'ABC Dental Clinic',
              description: 'Consultation Appointment Booking',
              order_id: (paymentOrderId && paymentOrderId.startsWith('order_') && !paymentOrderId.includes('active') && !paymentOrderId.includes('demo')) ? paymentOrderId : undefined,
              prefill: {
                contact: lastUserPhone || '+919876543210',
                name: lastUserName || 'Patient'
              },
              theme: {
                color: (clinicData.widget && clinicData.widget.theme_color) || '#0284c7'
              },
              handler: function(response) {
                const payId = response.razorpay_payment_id || 'pay_test_success';
                const ordId = response.razorpay_order_id || paymentOrderId;
                sendUserMessage(`Payment completed successfully via Razorpay (Payment ID: ${payId}, Order ID: ${ordId})`);
              },
              modal: {
                ondismiss: function() {}
              }
            };
            try {
              const rzp = new window.Razorpay(options);
              rzp.on('payment.failed', function(resp) {
                alert('Payment failed: ' + (resp.error ? resp.error.description : 'Transaction cancelled'));
              });
              rzp.open();
            } catch(e) {
              console.error('Razorpay open error:', e);
            }
          }
        };

        msgEl.appendChild(payContainer);
      }

      // =========================================================================
      // 7. GRAND BOOKING CONFIRMATION TICKET
      // =========================================================================
      if (role === 'assistant' && (cardType === 'booking_confirmed' || text.includes('CONFIRMED') || text.includes('Booking Reference') || text.includes('पक्की हो गई') || text.includes('ದೃಢೀಕರಿಸಲಾಗಿದೆ'))) {
        const refMatch = text.match(/(?:MED|ABC|XYZ)-[A-Za-z0-9\-]+/);
        const refCode = (extraData && extraData.reference_number) || (refMatch ? refMatch[0] : 'ABC-2026-CONF');
        const docN = (extraData && extraData.doctor_name) || activeDoctorName || 'Dr. Arvind Sharma';
        const patN = (extraData && extraData.patient_name) || lastUserName || 'Patient';
        const svcN = (extraData && extraData.service_name) || 'General Dental Consultation';
        const timN = (extraData && extraData.time) || activeHoldSlotTime || 'Scheduled Slot';
        const fallbackGcal = `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent(`[MediSlot] ${svcN} - ${patN}`)}&details=${encodeURIComponent(`Appointment Details:\n• Patient: ${patN}\n• Doctor: ${docN}\n• Service: ${svcN}\n• Reference: ${refCode}`)}&location=${encodeURIComponent(clinicData.clinic.name || 'Clinic')}`;
        const gcalLink = (extraData && (extraData.google_calendar_link || (extraData.google_calendar_event && (extraData.google_calendar_event.html_link || extraData.google_calendar_event.web_link)))) || fallbackGcal;

        const confContainer = document.createElement('div');
        confContainer.style.cssText = 'background:linear-gradient(135deg, #f0fdf4, #dcfce7); border:2px solid #22c55e; border-radius:16px; padding:16px; margin-top:12px; box-shadow:0 8px 24px rgba(34,197,94,0.18); width:100%;';
        confContainer.innerHTML = `
          <div style="text-align:center; margin-bottom:10px;">
            <div style="font-size:32px; line-height:1; margin-bottom:6px;">🎉</div>
            <div style="font-size:15px; font-weight:800; color:#15803d; letter-spacing:0.5px;">
              ${t.appointment_confirmed}
            </div>
            <div style="display:inline-flex; align-items:center; gap:6px; background:#16a34a; color:#ffffff; font-size:13px; font-weight:800; padding:4px 12px; border-radius:20px; margin-top:6px; box-shadow:0 2px 4px rgba(22,163,74,0.3);">
              <span>${refCode}</span>
              <button class="ms-copy-ref-btn" style="background:rgba(255,255,255,0.25); border:none; color:#ffffff; font-size:10px; font-weight:700; padding:2px 6px; border-radius:10px; cursor:pointer;" title="Copy Reference">
                ${t.copy_ref}
              </button>
            </div>
          </div>

          <div style="background:#ffffff; border-radius:10px; padding:10px 12px; border:1px solid #bbf7d0; font-size:12px; line-height:1.6; color:#1e293b;">
            <div style="display:flex; justify-content:space-between;">
              <span style="color:#64748b;">${t.ticket_patient}</span>
              <strong style="color:#0f172a;">${patN}</strong>
            </div>
            <div style="display:flex; justify-content:space-between;">
              <span style="color:#64748b;">${t.ticket_doctor}</span>
              <strong style="color:#0284c7;">${docN}</strong>
            </div>
            <div style="display:flex; justify-content:space-between;">
              <span style="color:#64748b;">${t.ticket_service}</span>
              <strong style="color:#0f172a;">${svcN}</strong>
            </div>
            <div style="display:flex; justify-content:space-between;">
              <span style="color:#64748b;">${t.ticket_time}</span>
              <strong style="color:#16a34a;">${timN}</strong>
            </div>
          </div>

          <div style="display:grid; grid-template-columns:1fr 1fr; gap:8px; margin-top:10px;">
            <button type="button" class="ms-ticket-resched-btn" style="display:flex; align-items:center; justify-content:center; gap:5px; background:#eff6ff; color:#1d4ed8; border:1px solid #bfdbfe; border-radius:9px; padding:8px 10px; font-size:11px; font-weight:700; cursor:pointer; transition:all 0.15s; box-shadow:0 1px 3px rgba(37,99,235,0.08);">
              ${t.reschedule_btn}
            </button>
            <button type="button" class="ms-ticket-cancel-btn" style="display:flex; align-items:center; justify-content:center; gap:5px; background:#fff1f2; color:#be123c; border:1px solid #fecdd3; border-radius:9px; padding:8px 10px; font-size:11px; font-weight:700; cursor:pointer; transition:all 0.15s; box-shadow:0 1px 3px rgba(225,29,72,0.08);">
              ${t.cancel_refund_btn}
            </button>
          </div>

          <div style="text-align:center; margin-top:10px; font-size:11px; color:#166534; font-weight:600;">
            ${t.ticket_notice}
          </div>
        `;

        const copyBtn = confContainer.querySelector('.ms-copy-ref-btn');
        if (copyBtn) {
          copyBtn.onclick = () => {
            navigator.clipboard.writeText(refCode);
            copyBtn.innerText = t.copied;
            setTimeout(() => { copyBtn.innerText = t.copy_ref; }, 2000);
          };
        }

        const reschedBtn = confContainer.querySelector('.ms-ticket-resched-btn');
        if (reschedBtn) {
          reschedBtn.onclick = () => {
            const promptText = currentLanguage === 'hi'
              ? `कृपया मेरी अपॉइंटमेंट ${refCode} का समय बदलें`
              : currentLanguage === 'kn'
              ? `ದಯವಿಟ್ಟು ನನ್ನ ಅಪಾಯಿಂಟ್‌ಮೆಂಟ್ ${refCode} ಮರುಹೊಂದಿಸಿ`
              : `Reschedule my appointment ${refCode}`;
            sendUserMessage(promptText);
          };
        }

        const cancelBtn = confContainer.querySelector('.ms-ticket-cancel-btn');
        if (cancelBtn) {
          cancelBtn.onclick = () => {
            const confirmMsg = currentLanguage === 'hi'
              ? `क्या आप संदर्भ ${refCode} के लिए अपॉइंटमेंट रद्द करके रिफंड शुरू करना चाहते हैं?`
              : currentLanguage === 'kn'
              ? `${refCode} ಅಪಾಯಿಂಟ್‌ಮೆಂಟ್ ರದ್ದುಮಾಡಿ ಮರುಪಾವತಿ ಪಡೆಯಲು ನೀವು ಖಚಿತವಾಗಿ ಬಯಸುವಿರಾ?`
              : `Are you sure you want to cancel appointment ${refCode} and initiate a refund?`;
            if (confirm(confirmMsg)) {
              const cancelPrompt = currentLanguage === 'hi'
                ? `अपॉइंटमेंट ${refCode} रद्द करें और रिफंड शुरू करें`
                : currentLanguage === 'kn'
                ? `ಅಪಾಯಿಂಟ್‌ಮೆಂಟ್ ${refCode} ರದ್ದುಮಾಡಿ ಮತ್ತು ಮರುಪಾವತಿ ಮಾಡಿ`
                : `Cancel appointment ${refCode} and initiate refund`;
              sendUserMessage(cancelPrompt);
            }
          };
        }
        if (copyBtn) {
          copyBtn.onclick = () => {
            navigator.clipboard.writeText(refCode);
            copyBtn.innerText = t.copied;
            setTimeout(() => { copyBtn.innerText = t.copy_ref; }, 2000);
          };
        }

        msgEl.appendChild(confContainer);
      }

      chatBody.appendChild(msgEl);
      chatBody.scrollTop = chatBody.scrollHeight;
    }

    function sendUserMessage(text) {
      if (!text || isSending) return;

      const phoneMatch = text.match(/(\+?\d[\d\s\-]{8,15}\d)/);
      if (phoneMatch) lastUserPhone = phoneMatch[1].replace(/[\s\-]/g, '');

      const nameMatch = text.match(/(?:patient|name|patient name):\s*([^,\n]+)/i);
      if (nameMatch) lastUserName = nameMatch[1].trim();

      appendMessage('user', text);

      if (!sessionToken) {
        appendMessage('assistant', 'Session initializing, please wait a moment...');
        return;
      }

      isSending = true;
      const chatBody = document.getElementById('ms-chat-body');
      const typing = document.createElement('div');
      typing.className = 'ms-typing-indicator';
      typing.id = 'ms-typing';
      typing.innerText = 'Assistant is processing...';
      chatBody.appendChild(typing);
      chatBody.scrollTop = chatBody.scrollHeight;

      fetch(`${API_BASE}/chat/messages`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          session_token: sessionToken,
          message: text,
          language: currentLanguage
        })
      })
      .then(res => res.json())
      .then(data => {
        const el = document.getElementById('ms-typing');
        if (el) el.remove();
        isSending = false;

        // Auto-sync UI language if server detected language (e.g. Indic speech input)
        if (data.language && data.language !== currentLanguage) {
          currentLanguage = data.language;
          const langBtns = document.querySelectorAll('.ms-lang-btn');
          langBtns.forEach(x => {
            if (x.getAttribute('data-lang') === currentLanguage) x.classList.add('active');
            else x.classList.remove('active');
          });
          updateLanguageUI();
        }

        appendMessage('assistant', data.reply, data.actions, data.data);
      })
      .catch(() => {
        const el = document.getElementById('ms-typing');
        if (el) el.remove();
        isSending = false;
        appendMessage('assistant', 'Sorry, I encountered an error connecting to the clinic booking service.');
      });
    }
  }

  if (document.body) {
    run();
  } else {
    document.addEventListener('DOMContentLoaded', run);
    window.addEventListener('load', run);
  }
})();
