/**
 * Yena Language Center - Employee Survey 2026 Script
 * Ready for GitHub Pages & LadiPage (Script/CSS embed)
 */
(function () {
  function initYenaSurveyApp() {
    const appRoot = document.getElementById("yena-survey-app") || document.body;
    if (!document.getElementById("yenaSurveyForm")) return;
    if (appRoot.dataset.yenaSurveyInitialized === "1") return;
    appRoot.dataset.yenaSurveyInitialized = "1";

    /**
         * =========================================================================
         * CẤU HÌNH KẾT NỐI GOOGLE SHEETS (BẮT BUỘC CẬP NHẬT TRƯỚC KHI XUẤT BẢN)
         * =========================================================================
         * Dán đường dẫn Web App URL từ Google Apps Script vào giữa dấu nháy kép bên dưới.
         * Ví dụ: "https://script.google.com/macros/s/AKfycbx.../exec"
         */
        const GOOGLE_SCRIPT_URL = "https://script.google.com/macros/s/AKfycbz5ahe3zxRiOLR_RW8j2zCKGVWI-Cgl_Mn1ZOFyr96DiNM6ODzkX9III0hmGRS-ZHZZ3w/exec";

        // Danh sách 14 nhận định Câu 06 (đúng nguyên văn theo phiếu PDF)
        const LIKERT_ITEMS = [
          { key: "q6_01", text: "Tôi biết rõ mình chịu trách nhiệm về những việc gì." },
          { key: "q6_02", text: "Tôi có thể hoàn thành khối lượng công việc trong giờ đã thỏa thuận." },
          { key: "q6_03", text: "Tôi được báo đủ sớm khi lịch làm việc thay đổi." },
          { key: "q6_04", text: "Tôi có đủ công cụ cần thiết để làm tốt công việc." },
          { key: "q6_05", text: "Tôi được chủ động chọn cách thực hiện công việc của mình." },
          { key: "q6_06", text: "Tôi nhận được thông tin cần thiết khi các bộ phận bàn giao việc." },
          { key: "q6_07", text: "Đồng nghiệp tôn trọng tôi khi chúng tôi bất đồng ý kiến." },
          { key: "q6_08", text: "Tôi có thể nêu vấn đề với quản lý mà không sợ bị đối xử bất lợi." },
          { key: "q6_09", text: "Quản lý góp ý cụ thể để tôi biết cách cải thiện công việc." },
          { key: "q6_10", text: "Những đóng góp của tôi được ghi nhận xứng đáng." },
          { key: "q6_11", text: "Tôi thấy cách phân công công việc ở Yena công bằng." },
          { key: "q6_12", text: "Tôi thấy mức lương hoặc thù lao tương xứng với công việc." },
          { key: "q6_13", text: "Tôi có cơ hội học thêm kỹ năng cần cho công việc." },
          { key: "q6_14", text: "Nhìn chung, tôi hài lòng khi làm việc tại Yena.", isSummary: true }
        ];

        const LIKERT_VALUES = ["1", "2", "3", "4", "5", "K"];
        const LIKERT_LABELS = {
          "1": "1 – Hoàn toàn không đồng ý",
          "2": "2 – Không đồng ý",
          "3": "3 – Trung lập",
          "4": "4 – Đồng ý",
          "5": "5 – Hoàn toàn đồng ý",
          "K": "K – Chưa đủ thông tin hoặc không áp dụng"
        };

        const DRAFT_STORAGE_KEY = "yena_employee_survey_2026_draft_v1";

        // Application state
        let currentStep = 1;
        let showAllMode = false;
        const likertState = {};
        let toastTimer = null;

        // DOM References
        const form = document.getElementById("yenaSurveyForm");
        const respondentNameInput = document.getElementById("respondentName");
        const respondentPhoneInput = document.getElementById("respondentPhone");
        const nameErrorEl = document.getElementById("nameError");
        const phoneErrorEl = document.getElementById("phoneError");
        const stepPills = document.querySelectorAll(".step-pill");
        const sections = document.querySelectorAll(".survey-section");
        const toggleViewBtn = document.getElementById("toggleViewBtn");
        const resetDraftBtn = document.getElementById("resetDraftBtn");
        const draftStatusText = document.getElementById("draftStatusText");
        const answeredCountChip = document.getElementById("answeredCountChip");
        const topProgressFill = document.getElementById("topProgressFill");
        const q6CountBadge = document.getElementById("q6CountBadge");
        const clearQ1Btn = document.getElementById("clearQ1Btn");
        const submitBtn = document.getElementById("submitBtn");
        const submitBtnLabel = document.getElementById("submitBtnLabel");
        const successScreen = document.getElementById("successScreen");
        const successTitle = document.getElementById("successTitle");
        const responseIdBadge = document.getElementById("responseIdBadge");
        const demoModeAlert = document.getElementById("demoModeAlert");
        const submitAnotherBtn = document.getElementById("submitAnotherBtn");
        const blankModal = document.getElementById("blankModal");
        const blankCancelBtn = document.getElementById("blankCancelBtn");
        const blankConfirmBtn = document.getElementById("blankConfirmBtn");
        const toastEl = document.getElementById("toast");

        // Toast Helper
        function showToast(msg) {
          toastEl.textContent = msg;
          toastEl.classList.add("show");
          clearTimeout(toastTimer);
          toastTimer = setTimeout(() => toastEl.classList.remove("show"), 3200);
        }

        // Build Question 06 Likert Matrix (Desktop Table + Mobile Cards)
        function renderLikertMatrix() {
          const tbody = document.getElementById("likertTableBody");
          const mobileList = document.getElementById("likertMobileList");
          tbody.innerHTML = "";
          mobileList.innerHTML = "";

          LIKERT_ITEMS.forEach((item, idx) => {
            // Desktop Table Row
            const tr = document.createElement("tr");
            if (item.isSummary) tr.className = "summary-row";

            const tdLabel = document.createElement("td");
            tdLabel.textContent = item.text;
            tr.appendChild(tdLabel);

            LIKERT_VALUES.forEach((val) => {
              const td = document.createElement("td");
              td.className = "likert-cell";
              const btn = document.createElement("button");
              btn.type = "button";
              btn.className = "likert-btn";
              btn.dataset.key = item.key;
              btn.dataset.val = val;
              btn.setAttribute("aria-label", `${item.text} - ${LIKERT_LABELS[val]}`);
              btn.setAttribute("aria-pressed", "false");
              btn.textContent = val;
              btn.addEventListener("click", () => toggleLikertValue(item.key, val));
              td.appendChild(btn);
              tr.appendChild(td);
            });
            tbody.appendChild(tr);

            // Mobile Card
            const card = document.createElement("div");
            card.className = "likert-m-card" + (item.isSummary ? " summary-row" : "");
            const p = document.createElement("p");
            p.className = "likert-m-statement";
            p.textContent = `${idx + 1}. ${item.text}`;
            card.appendChild(p);

            const optRow = document.createElement("div");
            optRow.className = "likert-m-options";
            LIKERT_VALUES.forEach((val) => {
              const btn = document.createElement("button");
              btn.type = "button";
              btn.className = "likert-m-btn";
              btn.dataset.key = item.key;
              btn.dataset.val = val;
              btn.textContent = val;
              btn.setAttribute("aria-pressed", "false");
              btn.addEventListener("click", () => toggleLikertValue(item.key, val));
              optRow.appendChild(btn);
            });
            card.appendChild(optRow);

            const chosen = document.createElement("div");
            chosen.className = "likert-m-chosen";
            chosen.id = `mobile-chosen-${item.key}`;
            card.appendChild(chosen);

            mobileList.appendChild(card);
          });
        }

        function toggleLikertValue(key, val) {
          if (likertState[key] === val) {
            delete likertState[key]; // Allow unselecting (optional question)
          } else {
            likertState[key] = val;
          }
          syncLikertUI(key);
          updateProgress();
          saveDraft();
        }

        function syncLikertUI(key) {
          const selectedVal = likertState[key] || null;
          document.querySelectorAll(`[data-key="${key}"]`).forEach((btn) => {
            const isSelected = btn.dataset.val === selectedVal;
            btn.classList.toggle("selected", isSelected);
            btn.setAttribute("aria-pressed", isSelected ? "true" : "false");
          });
          const mobileChosen = document.getElementById(`mobile-chosen-${key}`);
          if (mobileChosen) {
            mobileChosen.textContent = selectedVal ? `Đã chọn: ${LIKERT_LABELS[selectedVal]}` : "";
          }
          const count = Object.keys(likertState).length;
          q6CountBadge.textContent = `Đã đánh giá ${count}/14 nhận định`;
        }

        // Radio Q01 handling (allow unselecting by clicking selected option again or Clear button)
        function initRadioQ1() {
          const q1Items = document.querySelectorAll('#q1-card .choice-item[data-type="radio"]');
          q1Items.forEach((label) => {
            const input = label.querySelector('input[type="radio"]');
            label.addEventListener("click", (e) => {
              e.preventDefault();
              const wasChecked = input.checked;
              q1Items.forEach((item) => {
                item.classList.remove("selected");
                item.querySelector('input').checked = false;
              });
              if (!wasChecked) {
                input.checked = true;
                label.classList.add("selected");
              }
              clearQ1Btn.classList.toggle("visible", !wasChecked);
              updateProgress();
              saveDraft();
            });
          });

          clearQ1Btn.addEventListener("click", () => {
            q1Items.forEach((item) => {
              item.classList.remove("selected");
              item.querySelector('input').checked = false;
            });
            clearQ1Btn.classList.remove("visible");
            updateProgress();
            saveDraft();
          });
        }

        // Checkbox Groups Q10 & Q11 (Enforce max 2 selections smoothly)
        function initCheckboxGroup(groupName, badgeId) {
          const container = document.querySelector(`.choice-grid[data-group="${groupName}"]`);
          const maxSelect = parseInt(container.dataset.maxSelect, 10) || 2;
          const badge = document.getElementById(badgeId);
          const items = container.querySelectorAll('.choice-item[data-type="checkbox"]');

          function refreshGroupUI() {
            const checkedCount = Array.from(items).filter((el) => el.querySelector("input").checked).length;
            badge.textContent = `Chọn tối đa ${maxSelect} phương án • Đã chọn ${checkedCount}/${maxSelect}`;
            badge.classList.toggle("full", checkedCount >= maxSelect);
            items.forEach((el) => {
              const isChecked = el.querySelector("input").checked;
              el.classList.toggle("selected", isChecked);
              el.classList.toggle("dimmed", checkedCount >= maxSelect && !isChecked);
            });
          }

          items.forEach((label) => {
            const input = label.querySelector('input[type="checkbox"]');
            label.addEventListener("click", (e) => {
              e.preventDefault();
              const checkedCount = Array.from(items).filter((el) => el.querySelector("input").checked).length;
              if (input.checked) {
                input.checked = false;
              } else {
                if (checkedCount >= maxSelect) {
                  showToast(`Mỗi câu chọn tối đa ${maxSelect} phương án. Hãy bỏ chọn 1 mục hoặc ghi thêm ý khác ở Câu 12.`);
                  return;
                }
                input.checked = true;
              }
              refreshGroupUI();
              updateProgress();
              saveDraft();
            });
          });

          return refreshGroupUI;
        }

        // Step Navigation
        function goToStep(step, scrollTargetId = null) {
          currentStep = step;
          if (!showAllMode) {
            sections.forEach((sec) => {
              sec.classList.toggle("active", parseInt(sec.dataset.section, 10) === step);
            });
          }
          stepPills.forEach((pill) => {
            pill.classList.toggle("active", parseInt(pill.dataset.step, 10) === step);
          });

          if (scrollTargetId) {
            const target = document.getElementById(scrollTargetId);
            if (target) {
              const y = target.getBoundingClientRect().top + window.scrollY - 82;
              window.scrollTo({ top: Math.max(0, y), behavior: "smooth" });
              return;
            }
          }

          const secEl = document.getElementById(`section-${step}`);
          if (secEl) {
            const y = secEl.getBoundingClientRect().top + window.scrollY - 80;
            window.scrollTo({ top: Math.max(0, y), behavior: "smooth" });
          }
        }

        stepPills.forEach((pill) => {
          pill.addEventListener("click", () => {
            const step = parseInt(pill.dataset.step, 10);
            goToStep(step);
          });
        });

        document.querySelectorAll("[data-go-step]").forEach((btn) => {
          btn.addEventListener("click", () => {
            const step = parseInt(btn.dataset.goStep, 10);
            goToStep(step);
          });
        });

        // Jump buttons on Scientific Overview Chips
        document.querySelectorAll("[data-jump-step]").forEach((btn) => {
          btn.addEventListener("click", () => {
            const step = parseInt(btn.dataset.jumpStep, 10);
            const targetId = btn.dataset.jumpTarget;
            goToStep(step, targetId);
          });
        });

        // Toggle "Show All 3 Sections" vs "Step-by-Step"
        toggleViewBtn.addEventListener("click", () => {
          showAllMode = !showAllMode;
          appRoot.classList.toggle("show-all-sections", showAllMode);
          toggleViewBtn.classList.toggle("active", showAllMode);
          toggleViewBtn.textContent = showAllMode ? "Xem từng phần (3 bước)" : "Xem toàn bộ 3 phần";
          if (!showAllMode) {
            goToStep(currentStep);
          }
        });

        // Validate Respondent Info (Họ tên & SĐT)
        function validateRespondentInfo() {
          let valid = true;
          let firstInvalid = null;

          const nameVal = respondentNameInput.value.trim();
          const rawPhone = respondentPhoneInput.value.trim();
          const digitsOnly = rawPhone.replace(/[\s.\-()+]/g, "");
          const phoneValid = /^[0-9]{9,11}$/.test(digitsOnly);

          if (!nameVal) {
            respondentNameInput.classList.add("invalid");
            nameErrorEl.classList.add("visible");
            valid = false;
            firstInvalid = respondentNameInput;
          } else {
            respondentNameInput.classList.remove("invalid");
            nameErrorEl.classList.remove("visible");
          }

          if (!rawPhone || !phoneValid) {
            respondentPhoneInput.classList.add("invalid");
            phoneErrorEl.classList.add("visible");
            valid = false;
            if (!firstInvalid) firstInvalid = respondentPhoneInput;
          } else {
            respondentPhoneInput.classList.remove("invalid");
            phoneErrorEl.classList.remove("visible");
          }

          if (!valid && firstInvalid) {
            const card = document.getElementById("respondent-card");
            const y = card.getBoundingClientRect().top + window.scrollY - 88;
            window.scrollTo({ top: Math.max(0, y), behavior: "smooth" });
            setTimeout(() => firstInvalid.focus(), 300);
            showToast("Vui lòng điền đầy đủ Họ và tên và Số điện thoại hợp lệ trước khi gửi.");
          }

          return valid;
        }

        // Collect Form Data
        function collectPayload() {
          const q1Checked = form.querySelector('input[name="q1"]:checked');
          const q10Checked = Array.from(form.querySelectorAll('input[name="q10"]:checked')).map((el) => el.value);
          const q11Checked = Array.from(form.querySelectorAll('input[name="q11"]:checked')).map((el) => el.value);

          const data = {
            responseId: generateAnonId(),
            submittedAt: new Date().toISOString(),
            fullName: respondentNameInput.value.trim(),
            phone: respondentPhoneInput.value.trim(),
            q1: q1Checked ? q1Checked.value : "",
            q2: form.q2.value.trim(),
            q3: form.q3.value.trim(),
            q4: form.q4.value.trim(),
            q5: form.q5.value.trim(),
            q7: form.q7.value.trim(),
            q8: form.q8.value.trim(),
            q9: form.q9.value.trim(),
            q10: q10Checked.join("; "),
            q11: q11Checked.join("; "),
            q12: form.q12.value.trim(),
            q13: form.q13.value.trim(),
            q14: form.q14.value.trim(),
            q15: form.q15.value.trim()
          };

          LIKERT_ITEMS.forEach((item) => {
            data[item.key] = likertState[item.key] || "";
          });

          return data;
        }

        function generateAnonId() {
          const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
          let code = "YN26-";
          for (let i = 0; i < 6; i++) {
            code += chars[Math.floor(Math.random() * chars.length)];
          }
          return code;
        }

        // Count Answered Questions (out of 15)
        function countAnsweredQuestions() {
          let count = 0;
          if (form.querySelector('input[name="q1"]:checked')) count++;
          ["q2", "q3", "q4", "q5", "q7", "q8", "q9", "q12", "q13", "q14", "q15"].forEach((id) => {
            if (form[id].value.trim().length > 0) count++;
          });
          if (Object.keys(likertState).length > 0) count++;
          if (form.querySelectorAll('input[name="q10"]:checked').length > 0) count++;
          if (form.querySelectorAll('input[name="q11"]:checked').length > 0) count++;
          return count;
        }

        function updateProgress() {
          const answered = countAnsweredQuestions();
          answeredCountChip.textContent = `${answered}/15 câu`;
          const pct = Math.round((answered / 15) * 100);
          topProgressFill.style.width = `${pct}%`;
        }

        // Draft Auto-save & Restore
        function saveDraft() {
          try {
            const draft = {
              fullName: respondentNameInput.value,
              phone: respondentPhoneInput.value,
              q1: (form.querySelector('input[name="q1"]:checked') || {}).value || "",
              q2: form.q2.value,
              q3: form.q3.value,
              q4: form.q4.value,
              q5: form.q5.value,
              likert: likertState,
              q7: form.q7.value,
              q8: form.q8.value,
              q9: form.q9.value,
              q10: Array.from(form.querySelectorAll('input[name="q10"]:checked')).map((el) => el.value),
              q11: Array.from(form.querySelectorAll('input[name="q11"]:checked')).map((el) => el.value),
              q12: form.q12.value,
              q13: form.q13.value,
              q14: form.q14.value,
              q15: form.q15.value,
              savedAt: new Date().toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" })
            };
            localStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(draft));
            draftStatusText.textContent = `Đã lưu tạm lúc ${draft.savedAt}`;
          } catch (err) {
            // Ignore storage errors in restricted iframes/private browsing
          }
        }

        function restoreDraft(refreshQ10, refreshQ11) {
          try {
            const raw = localStorage.getItem(DRAFT_STORAGE_KEY);
            if (!raw) return;
            const draft = JSON.parse(raw);

            if (typeof draft.fullName === "string") respondentNameInput.value = draft.fullName;
            if (typeof draft.phone === "string") respondentPhoneInput.value = draft.phone;

            if (draft.q1) {
              const r = form.querySelector(`input[name="q1"][value="${CSS.escape(draft.q1)}"]`);
              if (r) {
                r.checked = true;
                r.closest(".choice-item").classList.add("selected");
                clearQ1Btn.classList.add("visible");
              }
            }

            ["q2", "q3", "q4", "q5", "q7", "q8", "q9", "q12", "q13", "q14", "q15"].forEach((id) => {
              if (typeof draft[id] === "string") form[id].value = draft[id];
            });

            if (draft.likert && typeof draft.likert === "object") {
              Object.keys(draft.likert).forEach((k) => {
                if (LIKERT_VALUES.includes(draft.likert[k])) {
                  likertState[k] = draft.likert[k];
                  syncLikertUI(k);
                }
              });
            }

            if (Array.isArray(draft.q10)) {
              draft.q10.slice(0, 2).forEach((val) => {
                const cb = form.querySelector(`input[name="q10"][value="${CSS.escape(val)}"]`);
                if (cb) cb.checked = true;
              });
              refreshQ10();
            }

            if (Array.isArray(draft.q11)) {
              draft.q11.slice(0, 2).forEach((val) => {
                const cb = form.querySelector(`input[name="q11"][value="${CSS.escape(val)}"]`);
                if (cb) cb.checked = true;
              });
              refreshQ11();
            }

            updateProgress();
            const hasAnyDraft =
              countAnsweredQuestions() > 0 ||
              respondentNameInput.value.trim().length > 0 ||
              respondentPhoneInput.value.trim().length > 0;
            if (hasAnyDraft && draft.savedAt) {
              draftStatusText.textContent = `Đã khôi phục bản nháp (${draft.savedAt})`;
            }
          } catch (err) {
            // Ignore corrupt draft
          }
        }

        function clearAllFields(refreshQ10, refreshQ11) {
          form.reset();
          respondentNameInput.classList.remove("invalid");
          respondentPhoneInput.classList.remove("invalid");
          nameErrorEl.classList.remove("visible");
          phoneErrorEl.classList.remove("visible");
          document.querySelectorAll(".choice-item").forEach((el) => {
            el.classList.remove("selected", "dimmed");
          });
          clearQ1Btn.classList.remove("visible");
          Object.keys(likertState).forEach((k) => delete likertState[k]);
          LIKERT_ITEMS.forEach((item) => syncLikertUI(item.key));
          refreshQ10();
          refreshQ11();
          try { localStorage.removeItem(DRAFT_STORAGE_KEY); } catch (e) {}
          draftStatusText.textContent = "Tiến độ tự động lưu tạm trên trình duyệt";
          updateProgress();
        }

        // Submit Flow to Google Sheets
        async function executeSubmit() {
          const payload = collectPayload();
          const isConfigured =
            GOOGLE_SCRIPT_URL &&
            GOOGLE_SCRIPT_URL.startsWith("https://script.google.com/") &&
            !GOOGLE_SCRIPT_URL.includes("PASTE_YOUR_GOOGLE_APPS_SCRIPT");

          submitBtn.disabled = true;
          submitBtn.classList.add("loading");
          submitBtnLabel.textContent = "Đang gửi phiếu khảo sát...";

          try {
            if (isConfigured) {
              // Using text/plain avoids CORS preflight OPTIONS with Google Apps Script Web Apps
              const res = await fetch(GOOGLE_SCRIPT_URL, {
                method: "POST",
                headers: { "Content-Type": "text/plain;charset=utf-8" },
                body: JSON.stringify(payload),
                redirect: "follow"
              });

              if (!res.ok) {
                throw new Error(`HTTP ${res.status}`);
              }
              demoModeAlert.classList.remove("visible");
            } else {
              // Demo preview mode when GOOGLE_SCRIPT_URL is not configured yet
              await new Promise((resolve) => setTimeout(resolve, 650));
              console.info("[Yena Survey Demo Payload]", payload);
              demoModeAlert.classList.add("visible");
            }

            // Show Thank You Screen
            try { localStorage.removeItem(DRAFT_STORAGE_KEY); } catch (e) {}
            form.style.display = "none";
            document.getElementById("utilityBar").style.display = "none";
            successTitle.textContent = payload.fullName
              ? `Cảm ơn ${payload.fullName} đã dành thời gian chia sẻ cùng Yena!`
              : "Cảm ơn bạn đã dành thời gian chia sẻ cùng Yena!";
            responseIdBadge.textContent = `Mã ghi nhận: ${payload.responseId}`;
            successScreen.classList.add("visible");
            window.scrollTo({ top: 0, behavior: "smooth" });
          } catch (err) {
            console.error("Submit error:", err);
            showToast("Không thể kết nối máy chủ Google Sheet. Dữ liệu của bạn vẫn được lưu tạm, vui lòng thử gửi lại!");
          } finally {
            submitBtn.disabled = false;
            submitBtn.classList.remove("loading");
            submitBtnLabel.textContent = "Gửi phiếu khảo sát";
          }
        }

        // Initialization
        renderLikertMatrix();
        initRadioQ1();
        const refreshQ10 = initCheckboxGroup("q10", "q10LimitBadge");
        const refreshQ11 = initCheckboxGroup("q11", "q11LimitBadge");
        restoreDraft(refreshQ10, refreshQ11);

        // Autosave & clear validation on respondent inputs
        respondentNameInput.addEventListener("input", () => {
          if (respondentNameInput.value.trim()) {
            respondentNameInput.classList.remove("invalid");
            nameErrorEl.classList.remove("visible");
          }
          saveDraft();
        });

        respondentPhoneInput.addEventListener("input", () => {
          const digits = respondentPhoneInput.value.replace(/[\s.\-()+]/g, "");
          if (/^[0-9]{9,11}$/.test(digits)) {
            respondentPhoneInput.classList.remove("invalid");
            phoneErrorEl.classList.remove("visible");
          }
          saveDraft();
        });

        // Autosave on textarea input
        form.querySelectorAll("textarea").forEach((ta) => {
          ta.addEventListener("input", () => {
            updateProgress();
            saveDraft();
          });
        });

        // Reset Draft Button
        resetDraftBtn.addEventListener("click", () => {
          const hasAnyInput =
            countAnsweredQuestions() > 0 ||
            respondentNameInput.value.trim().length > 0 ||
            respondentPhoneInput.value.trim().length > 0;
          if (!hasAnyInput) {
            showToast("Phiếu hiện đang trống.");
            return;
          }
          if (confirm("Bạn có chắc muốn xóa toàn bộ câu trả lời tạm trên trình duyệt để làm lại từ đầu?")) {
            clearAllFields(refreshQ10, refreshQ11);
            showToast("Đã xóa bản nháp.");
          }
        });

        // Form Submit Handler
        form.addEventListener("submit", (e) => {
          e.preventDefault();
          if (!validateRespondentInfo()) return;
          if (countAnsweredQuestions() === 0) {
            blankModal.classList.add("open");
          } else {
            executeSubmit();
          }
        });

        blankCancelBtn.addEventListener("click", () => {
          blankModal.classList.remove("open");
        });

        blankConfirmBtn.addEventListener("click", () => {
          blankModal.classList.remove("open");
          executeSubmit();
        });

        // Submit Another Response (useful on shared office devices)
        submitAnotherBtn.addEventListener("click", () => {
          clearAllFields(refreshQ10, refreshQ11);
          successScreen.classList.remove("visible");
          form.style.display = "block";
          document.getElementById("utilityBar").style.display = "flex";
          goToStep(1);
        });

    // Auto-notify parent iframe height (useful if embedded as iframe on LadiPage)
    function notifyParentHeight() {
      if (window.parent && window.parent !== window) {
        const h = Math.max(document.documentElement.scrollHeight, appRoot.scrollHeight);
        window.parent.postMessage({ type: "yena-survey-height", height: h }, "*");
      }
    }
    notifyParentHeight();
    if (typeof ResizeObserver !== "undefined") {
      new ResizeObserver(notifyParentHeight).observe(appRoot);
    }
    window.addEventListener("resize", notifyParentHeight);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initYenaSurveyApp);
  } else {
    initYenaSurveyApp();
  }
})();
