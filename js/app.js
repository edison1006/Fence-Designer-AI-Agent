      const form = document.getElementById("designerForm");
      const canvas = document.getElementById("fenceCanvas");
      const ctx = canvas.getContext("2d");
      const canvasWrap = document.querySelector(".canvas-wrap");
      const siteView = document.getElementById("siteView");
      const viewSwitcher = document.getElementById("viewSwitcher");
      const emptyNote = document.getElementById("emptyNote");
      const ruleCard = document.getElementById("ruleCard");
      const toast = document.getElementById("toast");
      const chatPanel = document.getElementById("chatPanel");
      const chatLauncher = document.getElementById("chatLauncher");
      const chatMessages = document.getElementById("chatMessages");
      const chatInput = document.getElementById("chatInput");
      let currentProfile = null;
      let currentDesign = null;
      let alternate = false;
      let siteAddress = "";
      const chatKnown = new Set();

      const labels = {
        styles: {
          horizontal: "Horizontal slat",
          vertical: "Vertical batten",
          picket: "Classic picket",
          panel: "Privacy panel",
        },
        materials: {
          cedar: "Cedar timber",
          pine: "Treated pine",
          aluminium: "Powder-coated aluminium",
          composite: "Charcoal composite",
        },
      };

      const materialData = {
        cedar: { color: "#926342", light: "#b9845b", rate: 530, spacing: "1.8–2.0 m" },
        pine: { color: "#bd8e58", light: "#d2aa76", rate: 410, spacing: "1.8–2.1 m" },
        aluminium: { color: "#353d3b", light: "#596360", rate: 610, spacing: "2.0–2.4 m" },
        composite: { color: "#625e58", light: "#7a756e", rate: 660, spacing: "1.8–2.0 m" },
      };

      function showToast(message) {
        toast.textContent = message;
        toast.classList.add("show");
        window.clearTimeout(showToast.timer);
        showToast.timer = window.setTimeout(() => toast.classList.remove("show"), 2200);
      }

      function setPreviewView(view) {
        const showConcept = view === "concept" && currentDesign;
        canvasWrap.classList.toggle("show-concept", Boolean(showConcept));
        viewSwitcher.querySelectorAll("button").forEach((button) => {
          button.classList.toggle("active", button.dataset.view === (showConcept ? "concept" : "site"));
        });

        if (showConcept) {
          document.getElementById("renderLabel").textContent =
            `${labels.materials[currentDesign.material]} · visual concept`;
        } else if (siteAddress) {
          document.getElementById("renderLabel").textContent = "Satellite site view · address located";
        }
      }

      function loadSiteView(address) {
        siteAddress = address;
        emptyNote.classList.remove("hidden");
        emptyNote.querySelector("strong").textContent = "Locating the property…";
        emptyNote.querySelector("span").textContent = address;
        document.getElementById("renderLabel").textContent = "Loading real site";

        const query = encodeURIComponent(address);
        siteView.src = `https://www.google.com/maps?q=${query}&output=embed&z=19&t=k`;
        viewSwitcher.classList.add("visible");
        setPreviewView("site");
        document.getElementById("conceptTitle").textContent = "Property site view";
        document.getElementById("conceptSubtitle").textContent = `${address} · satellite context`;
        document.getElementById("statusBadge").textContent = "Locating site";
      }

      siteView.addEventListener("load", () => {
        if (!siteAddress) return;
        emptyNote.classList.add("hidden");
        document.getElementById("renderLabel").textContent = "Satellite site view · address located";
        document.getElementById("statusBadge").textContent = "Site located";
      });

      function getProfile(address) {
        const value = address.toLowerCase();
        const profile = {
          authority: "Auckland Council",
          zone: "Residential preliminary profile",
          boundary: 2.0,
          frontSolid: 1.2,
          note: "Typical residential boundary assumptions applied. Confirm zoning, overlays, corner-sightline controls, covenants and title boundaries with Auckland Council before construction.",
        };

        if (/devonport|takapuna|northcote|birkenhead/.test(value)) {
          profile.zone = "North Shore residential profile";
          profile.note = "Coastal exposure and special character overlays may affect finishes or street-facing design. Check the property viewer and corrosion specification.";
        } else if (/ponsonby|parnell|grey lynn|herne bay|freemans bay/.test(value)) {
          profile.zone = "Central special-character signal";
          profile.frontSolid = 1.0;
          profile.note = "Special character or heritage controls may apply to street-facing fences. Treat the front-height figure as a conservative design guide pending site confirmation.";
        } else if (/howick|pakuranga|botany|flat bush/.test(value)) {
          profile.zone = "East Auckland residential profile";
          profile.note = "Check subdivision consent notices and private covenants as these can be more restrictive than council baseline controls.";
        } else if (/piha|muriwai|waitakere|titirangi/.test(value)) {
          profile.zone = "Waitākere / coastal hazard signal";
          profile.boundary = 1.8;
          profile.note = "High-wind, slope, vegetation or natural-hazard constraints may apply. Engineering and site-specific footing advice are recommended.";
        } else if (/manukau|papatoetoe|mangere|otahuhu/.test(value)) {
          profile.zone = "South Auckland residential profile";
          profile.note = "Standard residential assumptions applied; check flood plains, overland flow paths and vehicle-access sightlines before fixing the fence line.";
        }

        return profile;
      }

      function applyProfile() {
        const address = document.getElementById("address").value.trim();
        if (!address) {
          showToast("Add a property address first.");
          document.getElementById("address").focus();
          return null;
        }

        currentProfile = getProfile(address);
        document.getElementById("authorityName").textContent = currentProfile.authority;
        document.getElementById("zoneName").textContent = currentProfile.zone;
        document.getElementById("maxHeight").textContent = `${currentProfile.boundary.toFixed(1)} m`;
        document.getElementById("frontHeight").textContent = `${currentProfile.frontSolid.toFixed(1)} m solid`;
        document.getElementById("consentRule").textContent = `Check above ${currentProfile.boundary.toFixed(1)} m`;
        document.getElementById("ruleNote").textContent = currentProfile.note;
        ruleCard.classList.add("visible");
        loadSiteView(address);
        showToast("Preliminary council profile created.");
        return currentProfile;
      }

      function drawBackground() {
        const w = canvas.width;
        const h = canvas.height;
        const sky = ctx.createLinearGradient(0, 0, 0, h);
        sky.addColorStop(0, alternate ? "#bacbc7" : "#b6d1d0");
        sky.addColorStop(0.62, alternate ? "#e8dfca" : "#e9dfc9");
        sky.addColorStop(1, "#8e9d73");
        ctx.fillStyle = sky;
        ctx.fillRect(0, 0, w, h);

        ctx.fillStyle = alternate ? "#556b4d" : "#607953";
        ctx.beginPath();
        ctx.moveTo(0, 390);
        for (let x = 0; x <= w; x += 80) {
          ctx.lineTo(x, 350 + Math.sin(x * 0.018) * 18);
        }
        ctx.lineTo(w, h);
        ctx.lineTo(0, h);
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = "#f0eee6";
        ctx.fillRect(alternate ? 610 : 680, 205, 390, 260);
        ctx.fillStyle = "#3f4742";
        ctx.beginPath();
        ctx.moveTo(alternate ? 560 : 630, 215);
        ctx.lineTo(alternate ? 805 : 875, 76);
        ctx.lineTo(alternate ? 1050 : 1120, 215);
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = "#726353";
        ctx.fillRect(alternate ? 760 : 830, 305, 86, 160);
        ctx.fillStyle = "#93afaf";
        ctx.fillRect(alternate ? 650 : 720, 255, 90, 82);
        ctx.fillRect(alternate ? 872 : 942, 255, 90, 82);

        ctx.fillStyle = "#7f9367";
        ctx.fillRect(0, 445, w, 230);
        ctx.fillStyle = "rgba(255,255,255,.18)";
        for (let i = 0; i < 85; i++) {
          const x = (i * 83) % w;
          const y = 460 + ((i * 47) % 190);
          ctx.fillRect(x, y, 2, 7);
        }
      }

      function drawFence(style, material, height) {
        const data = materialData[material];
        const w = canvas.width;
        const baseY = 590;
        const fenceHeight = Math.min(285, 145 + (height - 0.9) * 115);
        const topY = baseY - fenceHeight;
        const slope = alternate ? -0.035 : 0.025;
        const yAt = (x) => topY + (x - w / 2) * slope;
        const baseAt = (x) => baseY + (x - w / 2) * slope;

        ctx.fillStyle = "rgba(25, 33, 28, .25)";
        ctx.fillRect(0, baseY + 8, w, 22);

        for (let x = 14; x < w; x += 185) {
          ctx.fillStyle = material === "aluminium" ? "#272e2c" : "#564131";
          ctx.fillRect(x, yAt(x) - 14, 22, fenceHeight + 34);
        }

        ctx.strokeStyle = "rgba(255,255,255,.16)";
        ctx.lineWidth = 1;

        if (style === "horizontal") {
          for (let y = 0; y < fenceHeight; y += 24) {
            ctx.fillStyle = y % 48 === 0 ? data.light : data.color;
            ctx.fillRect(0, topY + y, w, 19);
          }
        } else if (style === "vertical") {
          for (let x = 0; x < w; x += 27) {
            ctx.fillStyle = x % 54 === 0 ? data.light : data.color;
            ctx.fillRect(x, yAt(x), 21, fenceHeight);
          }
          ctx.fillStyle = data.color;
          ctx.fillRect(0, topY + 38, w, 18);
          ctx.fillRect(0, baseY - 52, w, 18);
        } else if (style === "picket") {
          for (let x = 0; x < w; x += 34) {
            ctx.fillStyle = x % 68 === 0 ? data.light : data.color;
            ctx.beginPath();
            ctx.moveTo(x, yAt(x) + 18);
            ctx.lineTo(x + 12, yAt(x));
            ctx.lineTo(x + 24, yAt(x) + 18);
            ctx.lineTo(x + 24, baseAt(x));
            ctx.lineTo(x, baseAt(x));
            ctx.closePath();
            ctx.fill();
          }
          ctx.fillStyle = data.color;
          ctx.fillRect(0, topY + 55, w, 18);
          ctx.fillRect(0, baseY - 55, w, 18);
        } else {
          for (let x = 0; x < w; x += 190) {
            ctx.fillStyle = x % 380 === 0 ? data.light : data.color;
            ctx.fillRect(x + 5, yAt(x), 175, fenceHeight);
            ctx.strokeRect(x + 5, yAt(x), 175, fenceHeight);
          }
        }

      }

      function renderConcept(design) {
        drawBackground();
        drawFence(design.style, design.material, design.height);
        const shade = ctx.createLinearGradient(0, 0, 0, canvas.height);
        shade.addColorStop(0, "rgba(18, 25, 21, .02)");
        shade.addColorStop(1, "rgba(18, 25, 21, .22)");
        ctx.fillStyle = shade;
        ctx.fillRect(0, 0, canvas.width, canvas.height);
      }

      function formatMoney(value) {
        return new Intl.NumberFormat("en-NZ", {
          style: "currency",
          currency: "NZD",
          maximumFractionDigits: 0,
        }).format(value);
      }

      function generateDesign() {
        const data = new FormData(form);
        const address = data.get("address").trim();
        const style = data.get("style");
        const material = data.get("material");
        const position = data.get("position");
        const height = Number(data.get("height"));
        const length = Number(data.get("length"));
        const budget = Number(data.get("budget"));

        if (!currentProfile) applyProfile();
        if (!currentProfile) return;

        const rate = materialData[material].rate;
        const styleFactor = style === "panel" ? 1.12 : style === "picket" ? 0.9 : 1;
        const heightFactor = height > 1.8 ? 1.14 : height < 1.4 ? 0.84 : 1;
        const estimate = length * rate * styleFactor * heightFactor;
        const low = estimate * 0.9;
        const high = estimate * 1.16;
        const threshold = position === "front" ? currentProfile.frontSolid : currentProfile.boundary;
        const compliant = height <= threshold && position !== "pool";
        const budgetFit = budget >= low;

        currentDesign = { address, style, material, position, height, length };
        alternate = false;
        renderConcept(currentDesign);
        emptyNote.classList.add("hidden");
        viewSwitcher.classList.add("visible");
        setPreviewView("concept");
        document.getElementById("renderProgress").classList.add("active");
        document.getElementById("conceptTitle").textContent = `${labels.styles[style]} concept`;
        document.getElementById("conceptSubtitle").textContent = `${address} · ${length} m boundary · ${height.toFixed(1)} m high`;
        document.getElementById("renderLabel").textContent = `${labels.materials[material]} · visual concept`;
        document.getElementById("statusBadge").textContent = "Concept generated";

        const intent = position === "front"
          ? "The street-facing design keeps a measured rhythm and avoids making the frontage feel closed."
          : "The selected profile balances privacy, wind permeability and a clean residential finish.";
        const budgetSentence = budgetFit
          ? `The preliminary ${formatMoney(low)}–${formatMoney(high)} range sits within the entered budget.`
          : `The preliminary ${formatMoney(low)}–${formatMoney(high)} range is above the entered budget; treated pine or shorter panel runs may close the gap.`;

        document.getElementById("recommendation").textContent =
          `${intent} Use posts at ${materialData[material].spacing}, hot-dip galvanised or stainless fixings, and confirm underground services before excavation. ${budgetSentence}`;

        const complianceBox = document.getElementById("complianceBox");
        complianceBox.classList.toggle("warning", !compliant);
        document.getElementById("complianceTitle").textContent = compliant
          ? "No height conflict found in the preliminary profile"
          : position === "pool"
            ? "Pool barrier rules require a specialist check"
            : "Selected height needs a closer planning check";
        document.getElementById("complianceText").textContent = compliant
          ? `At ${height.toFixed(1)} m, the concept is within the ${threshold.toFixed(1)} m design guide used for this ${position} boundary. Site overlays and title constraints still need confirmation.`
          : position === "pool"
            ? "Pool barriers have specific non-climbable zones, gates and compliance requirements. Do not rely on a standard boundary-fence profile."
            : `The ${height.toFixed(1)} m selection exceeds the ${threshold.toFixed(1)} m preliminary guide for this position. Check Auckland Council requirements before ordering materials.`;

        document.getElementById("specMaterial").textContent = labels.materials[material];
        document.getElementById("specStyle").textContent = labels.styles[style];
        document.getElementById("specCost").textContent = `${formatMoney(low)}–${formatMoney(high)}`;
        document.getElementById("specSpacing").textContent = materialData[material].spacing;
        showToast("Fence concept generated.");
      }

      function toggleChat(open) {
        chatPanel.classList.toggle("open", open);
        chatPanel.setAttribute("aria-hidden", String(!open));
        chatLauncher.setAttribute("aria-expanded", String(open));
        document.getElementById("chatNotification").classList.add("hidden");
        if (open) {
          window.setTimeout(() => chatInput.focus(), 120);
        }
      }

      function addChatMessage(role, text) {
        const message = document.createElement("div");
        message.className = `chat-message ${role}`;

        if (role === "bot") {
          const avatar = document.createElement("span");
          avatar.className = "message-avatar";
          avatar.setAttribute("aria-hidden", "true");
          avatar.textContent = "F";
          message.appendChild(avatar);
        }

        const bubble = document.createElement("div");
        bubble.className = "message-bubble";
        bubble.textContent = text;
        message.appendChild(bubble);
        chatMessages.appendChild(message);
        chatMessages.scrollTop = chatMessages.scrollHeight;
        return message;
      }

      function addTypingIndicator() {
        const message = document.createElement("div");
        message.className = "chat-message bot typing";
        const avatar = document.createElement("span");
        avatar.className = "message-avatar";
        avatar.textContent = "F";
        const bubble = document.createElement("div");
        bubble.className = "message-bubble";
        for (let index = 0; index < 3; index += 1) {
          const dot = document.createElement("span");
          dot.className = "typing-dot";
          bubble.appendChild(dot);
        }
        message.append(avatar, bubble);
        chatMessages.appendChild(message);
        chatMessages.scrollTop = chatMessages.scrollHeight;
        return message;
      }

      function setRadioValue(name, value) {
        const input = document.querySelector(`input[name="${name}"][value="${value}"]`);
        if (input) input.checked = true;
      }

      function parseFenceRequest(message) {
        const text = message.trim();
        const lower = text.toLowerCase();
        const updates = {};

        const chineseAddress = text.match(/地址(?:是|在|：|:)?\s*(.+?)(?=[，。；]|\s*(?:想|需要|要做|建|装)|$)/);
        const englishAddress = text.match(
          /(?:address\s*(?:is|:)?|property\s+(?:is\s+)?at|located\s+at|i\s+live\s+at|at)\s+(.+?)(?=[,，]?\s+(?:and|where|with|i\s+(?:want|need)|we\s+(?:want|need))\b|$)/i,
        );
        const addressMatch = chineseAddress?.[1] || englishAddress?.[1];
        if (addressMatch && /\d/.test(addressMatch)) {
          updates.address = addressMatch.replace(/[,.，。]+$/, "").trim();
        }

        const heightMatch =
          lower.match(/(?:height|high|高|高度)\s*(?:is|of|为|是|:)?\s*(\d+(?:\.\d+)?)\s*(?:m|metres?|meters?|米)?/) ||
          lower.match(/(\d+(?:\.\d+)?)\s*(?:m|metres?|meters?|米)\s*(?:high|高)/);
        if (heightMatch) updates.height = Number(heightMatch[1]);

        const lengthMatch =
          lower.match(/(?:length|long|总长|长度|长)\s*(?:is|of|为|是|:)?\s*(\d+(?:\.\d+)?)\s*(?:m|metres?|meters?|米)?/) ||
          lower.match(/(\d+(?:\.\d+)?)\s*(?:m|metres?|meters?|米)\s*(?:long|长)/);
        if (lengthMatch) updates.length = Number(lengthMatch[1]);

        const metricValues = [...lower.matchAll(/(\d+(?:\.\d+)?)\s*(?:m|metres?|meters?|米)/g)]
          .map((match) => Number(match[1]));
        if (!updates.length) {
          const likelyLength = metricValues.find((value) => value >= 3);
          if (likelyLength) updates.length = likelyLength;
        }
        if (!updates.height && metricValues.length === 1 && /front|side|rear|back|fence|围栏|前院|侧院|后院/.test(lower)) {
          const likelyHeight = metricValues[0];
          if (likelyHeight < 3) updates.height = likelyHeight;
        }

        const budgetMatch =
          lower.match(/(?:budget|预算)\s*(?:is|of|为|是|:|大约|约)?\s*(?:nz\$?|\$|nzd|人民币)?\s*([\d,]+)/) ||
          lower.match(/(?:nz\$?|\$|nzd)\s*([\d,]+)/);
        if (budgetMatch) updates.budget = Number(budgetMatch[1].replace(/,/g, ""));

        if (/front\s*(?:yard|boundary|fence)?|前院|前边界|临街/.test(lower)) updates.position = "front";
        else if (/side\s*(?:yard|boundary|fence)?|侧院|侧边界/.test(lower)) updates.position = "side";
        else if (/rear|back\s*(?:yard|garden|boundary|fence)?|后院|后边界/.test(lower)) updates.position = "rear";
        else if (/pool|swimming|泳池/.test(lower)) updates.position = "pool";

        if (/horizontal|横向|横板/.test(lower)) updates.style = "horizontal";
        else if (/vertical|竖向|竖板|batten/.test(lower)) updates.style = "vertical";
        else if (/picket|尖桩|栅栏式|开放式/.test(lower)) updates.style = "picket";
        else if (/privacy|private|隐私|隔音|panel|封闭/.test(lower)) updates.style = "panel";

        if (/cedar|雪松/.test(lower)) updates.material = "cedar";
        else if (/treated\s*pine|pine|松木|防腐木/.test(lower)) updates.material = "pine";
        else if (/aluminium|aluminum|铝合金|铝制/.test(lower)) updates.material = "aluminium";
        else if (/composite|复合材料|塑木/.test(lower)) updates.material = "composite";

        if (/affordable|cheapest|lower cost|low cost|便宜|经济|性价比|省钱/.test(lower)) {
          updates.material = "pine";
        }
        if (/more privacy|maximum privacy|更隐私|高隐私|遮挡/.test(lower)) {
          updates.style = "panel";
          if (!updates.material) updates.material = "composite";
        }

        const wantsGenerate = /generate|create|show me|design it|开始生成|生成|出图|效果图|用当前/.test(lower);
        const wantsRules = /rule|allowed|consent|compliance|法规|规定|允许|许可|合规/.test(lower);
        const confirms = /^(yes|ok|okay|sure|go ahead|好的|可以|开始)$/i.test(text);
        return { updates, wantsGenerate, wantsRules, confirms };
      }

      function applyChatUpdates(updates) {
        const changed = [];
        const fieldLabels = {
          address: "address",
          height: "height",
          length: "length",
          budget: "budget",
          position: "fence position",
          style: "style",
          material: "material",
        };

        Object.entries(updates).forEach(([key, value]) => {
          if (key === "style" || key === "material") {
            setRadioValue(key, value);
          } else {
            const field = document.getElementById(key);
            if (field) field.value = value;
          }
          chatKnown.add(key);
          changed.push(fieldLabels[key]);
        });

        if (updates.address) {
          currentProfile = null;
          ruleCard.classList.remove("visible");
        }
        return changed;
      }

      function currentChatSummary() {
        const data = new FormData(form);
        return `${labels.materials[data.get("material")]}, ${labels.styles[data.get("style")].toLowerCase()}, ` +
          `${data.get("height")} m high and ${data.get("length")} m long on the ${data.get("position")} boundary`;
      }

      function nextMissingQuestion() {
        const questions = [
          ["address", "What is the property address? I’ll use it to create a preliminary Auckland Council profile."],
          ["position", "Is the fence on the front, side, rear, or around a pool?"],
          ["height", "How high should the fence be?"],
          ["length", "Approximately how many metres long is the fence?"],
          ["style", "Which look do you prefer: horizontal slat, vertical batten, picket, or a solid privacy panel?"],
          ["material", "Which material would you like: cedar, treated pine, aluminium, or composite?"],
        ];
        return questions.find(([field]) => !chatKnown.has(field))?.[1] || "";
      }

      function buildChatResponse(parsed, changed) {
        const { updates, wantsGenerate, wantsRules, confirms } = parsed;
        const explicitGenerate = wantsGenerate || confirms;

        if (Object.keys(updates).length === 0 && !explicitGenerate && !wantsRules) {
          return "I can translate your requirements into the design form. Include any details you know: address, boundary position, height, length, budget, style, or material.";
        }

        if (wantsRules && (chatKnown.has("address") || document.getElementById("address").value.trim())) {
          applyProfile();
        }

        const readyFromConversation = ["address", "position", "height", "length", "style", "material"]
          .every((field) => chatKnown.has(field));

        if (explicitGenerate || readyFromConversation) {
          generateDesign();
          return `Done — I generated a ${currentChatSummary()}.\n\nThe council signal, estimated range and construction recommendation are now shown in the workspace.`;
        }

        const acknowledgement = changed.length
          ? `I’ve updated the ${changed.join(", ")} in your design.`
          : "I’ve checked the current project information.";
        const nextQuestion = nextMissingQuestion();
        return nextQuestion ? `${acknowledgement}\n\n${nextQuestion}` : `${acknowledgement}\n\nSay “generate” when you’re ready to see the concept.`;
      }

      function submitChatMessage(message) {
        const cleanMessage = message.trim();
        if (!cleanMessage) return;

        addChatMessage("user", cleanMessage);
        chatInput.value = "";
        chatInput.style.height = "";
        document.getElementById("chatSuggestions").style.display = "none";

        const parsed = parseFenceRequest(cleanMessage);
        const changed = applyChatUpdates(parsed.updates);
        const typing = addTypingIndicator();

        window.setTimeout(() => {
          typing.remove();
          addChatMessage("bot", buildChatResponse(parsed, changed));
        }, 420);
      }

      document.getElementById("checkRules").addEventListener("click", applyProfile);

      document.getElementById("address").addEventListener("input", () => {
        currentProfile = null;
        ruleCard.classList.remove("visible");
        siteAddress = "";
        siteView.removeAttribute("src");
        viewSwitcher.classList.remove("visible");
        canvasWrap.classList.remove("show-concept");
        emptyNote.classList.remove("hidden");
        emptyNote.querySelector("strong").textContent = "Locate the property.";
        emptyNote.querySelector("span").textContent = "Click “Check rules” to load the real site.";
        document.getElementById("renderLabel").textContent = "Enter address for site view";
      });

      form.addEventListener("submit", (event) => {
        event.preventDefault();
        generateDesign();
      });

      document.querySelectorAll('input[name="style"], input[name="material"]').forEach((input) => {
        input.addEventListener("change", () => {
          if (currentDesign) generateDesign();
        });
      });

      document.getElementById("alternateView").addEventListener("click", () => {
        if (!currentDesign) {
          showToast("Generate a concept first.");
          return;
        }
        alternate = !alternate;
        renderConcept(currentDesign);
        showToast(alternate ? "Alternate view applied." : "Primary view restored.");
      });

      document.getElementById("downloadImage").addEventListener("click", () => {
        if (!currentDesign) {
          showToast("Generate a concept first.");
          return;
        }
        const link = document.createElement("a");
        link.download = `fence-concept-${currentDesign.style}-${currentDesign.material}.png`;
        link.href = canvas.toDataURL("image/png");
        link.click();
        showToast("PNG concept downloaded.");
      });

      viewSwitcher.querySelectorAll("button").forEach((button) => {
        button.addEventListener("click", () => {
          if (button.dataset.view === "concept" && !currentDesign) {
            showToast("Generate a fence concept first.");
            return;
          }
          setPreviewView(button.dataset.view);
        });
      });

      chatLauncher.addEventListener("click", () => {
        toggleChat(!chatPanel.classList.contains("open"));
      });

      document.getElementById("chatClose").addEventListener("click", () => toggleChat(false));

      document.getElementById("chatForm").addEventListener("submit", (event) => {
        event.preventDefault();
        submitChatMessage(chatInput.value);
      });

      chatInput.addEventListener("keydown", (event) => {
        if (event.key === "Enter" && !event.shiftKey) {
          event.preventDefault();
          submitChatMessage(chatInput.value);
        }
      });

      chatInput.addEventListener("input", () => {
        chatInput.style.height = "auto";
        chatInput.style.height = `${Math.min(chatInput.scrollHeight, 100)}px`;
      });

      document.querySelectorAll("#chatSuggestions button").forEach((button) => {
        button.addEventListener("click", () => submitChatMessage(button.dataset.message));
      });

      drawBackground();
