
/* =========================================
   GedBarh — Application Engine
   Connect Beyond Boundaries.
========================================= */

document.addEventListener("DOMContentLoaded", () => {

    // APPLICATION STATE
    let contacts = [];
    let conversations = {};
    let activeContactId = null;
    let totalMessages = 0;

    // ELEMENTS
    const conversationList = document.getElementById("conversation-list");
    const contactsGrid = document.getElementById("contacts-grid");

    const welcomeScreen = document.getElementById("welcome-screen");
    const activeChat = document.getElementById("active-chat");

    const chatName = document.getElementById("chat-name");
    const chatAvatar = document.getElementById("chat-avatar");
    const chatStatus = document.getElementById("chat-status");

    const messagesArea = document.getElementById("messages-area");
    const messageInput = document.getElementById("message-input");

    const messageCount = document.getElementById("messages-total");
    const contactCount = document.getElementById("contacts-total");
    const unreadCount = document.getElementById("unread-count");

    const contactModal = document.getElementById("contact-modal");
    const contactNameInput = document.getElementById("contact-name");
    const contactInitialInput = document.getElementById("contact-initial");

    // STORAGE
    function saveData() {
        const data = {
            contacts,
            conversations,
            totalMessages
        };

        localStorage.setItem("gedbarh_data", JSON.stringify(data));
    }

    function loadData() {
        try {
            const saved = localStorage.getItem("gedbarh_data");

            if (!saved) return;

            const data = JSON.parse(saved);

            contacts = Array.isArray(data.contacts) ? data.contacts : [];
            conversations = data.conversations || {};
            totalMessages = Number(data.totalMessages) || 0;

        } catch (error) {
            console.error("Could not load GedBarh data:", error);
            contacts = [];
            conversations = {};
            totalMessages = 0;
        }
    }

    // HELPERS
    function createId() {
        return "contact_" + Date.now() + "_" +
            Math.random().toString(36).slice(2, 8);
    }

    function getInitial(name) {
        return name.trim().charAt(0).toUpperCase();
    }

    function escapeHTML(value) {
        return String(value).replace(/[&<>"']/g, character => ({
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#039;"
        })[character]);
    }

    function updateStatistics() {
        contactCount.textContent = contacts.length;
        messageCount.textContent = totalMessages;

        unreadCount.textContent = "0";
        unreadCount.style.display = "none";
    }

    // NAVIGATION
    function showView(viewName) {

        document.querySelectorAll(".view").forEach(view => {
            view.classList.remove("active");
        });

        const selectedView = document.getElementById(viewName + "-view");

        if (selectedView) {
            selectedView.classList.add("active");
        }

        document.querySelectorAll(".nav-item").forEach(button => {
            button.classList.toggle(
                "active",
                button.dataset.view === viewName
            );
        });

        const pageName = {
            messages: "Messages",
            contacts: "Contacts",
            discover: "Discover",
            profile: "My Profile",
            settings: "Settings"
        };

        document.getElementById("breadcrumb-page").textContent =
            pageName[viewName] || "Workspace";
    }

    document.querySelectorAll(".nav-item").forEach(button => {
        button.addEventListener("click", () => {
            showView(button.dataset.view);
        });
    });

    document.getElementById("settings-btn").addEventListener("click", () => {
        showView("settings");
    });

    document.getElementById("profile-btn").addEventListener("click", () => {
        showView("profile");
    });

    // CONTACT MODAL
    function openContactModal() {
        contactNameInput.value = "";
        contactInitialInput.value = "";
        contactModal.classList.remove("hidden");
        contactNameInput.focus();
    }

    function closeContactModal() {
        contactModal.classList.add("hidden");
    }

    document.getElementById("new-chat-btn")
        .addEventListener("click", openContactModal);

    document.getElementById("add-contact-btn")
        .addEventListener("click", openContactModal);

    document.getElementById("add-conversation")
        .addEventListener("click", openContactModal);

    document.getElementById("welcome-new-chat")
        .addEventListener("click", openContactModal);

    document.getElementById("close-modal")
        .addEventListener("click", closeContactModal);

    document.getElementById("cancel-contact")
        .addEventListener("click", closeContactModal);

    contactModal.addEventListener("click", event => {
        if (event.target === contactModal) {
            closeContactModal();
        }
    });

    // CREATE CONTACT
    document.getElementById("save-contact")
        .addEventListener("click", () => {

            const name = contactNameInput.value.trim();

            if (!name) {
                alert("Please enter the contact's name.");
                contactNameInput.focus();
                return;
            }

            const id = createId();

            const contact = {
                id,
                name,
                initial: getInitial(name)
            };

            contacts.push(contact);
            conversations[id] = [];

            saveData();

            renderContacts();
            renderConversationList();
            updateStatistics();

            closeContactModal();

            openConversation(id);
        });

    // CONTACT DISPLAY
    function renderContacts() {

        if (contacts.length === 0) {
            contactsGrid.innerHTML = `
                <div class="empty-state">
                    <h3>No contacts yet</h3>
                    <p>Add your first contact to start connecting.</p>
                </div>
            `;
            return;
        }

        contactsGrid.innerHTML = contacts.map(contact => `
            <div class="contact-card">
                <div class="avatar">
                    ${escapeHTML(contact.initial)}
                </div>

                <h3>${escapeHTML(contact.name)}</h3>

                <p>GedBarh contact</p>

                <button class="primary-btn"
                    data-open-contact="${escapeHTML(contact.id)}">
                    Message
                </button>
            </div>
        `).join("");

        contactsGrid.querySelectorAll("[data-open-contact]")
            .forEach(button => {
                button.addEventListener("click", () => {
                    openConversation(button.dataset.openContact);
                });
            });
    }

    // CONVERSATION LIST
    function renderConversationList() {

        if (contacts.length === 0) {
            conversationList.innerHTML = `
                <div class="empty-conversations">
                    <span>✉</span>
                    <p>No conversations yet.</p>
                    <small>Start connecting with people.</small>
                </div>
            `;
            return;
        }

        conversationList.innerHTML = contacts.map(contact => {

            const messages = conversations[contact.id] || [];
            const lastMessage = messages[messages.length - 1];

            return `
                <button class="conversation-item"
                    data-conversation="${escapeHTML(contact.id)}"
                    style="
                        width:100%;
                        display:flex;
                        align-items:center;
                        gap:10px;
                        padding:10px;
                        margin-bottom:5px;
                        border-radius:10px;
                        background:${activeContactId === contact.id
                            ? "rgba(22,138,197,0.25)"
                            : "transparent"};
                        color:white;
                        text-align:left;
                    ">

                    <div class="avatar">
                        ${escapeHTML(contact.initial)}
                    </div>

                    <div style="min-width:0;flex:1;">
                        <strong style="display:block;font-size:12px;">
                            ${escapeHTML(contact.name)}
                        </strong>

                        <small style="
                            display:block;
                            font-size:10px;
                            color:rgba(255,255,255,0.55);
                            overflow:hidden;
                            text-overflow:ellipsis;
                            white-space:nowrap;
                            margin-top:4px;
                        ">
                            ${lastMessage
                                ? escapeHTML(lastMessage.text)
                                : "Start a conversation"}
                        </small>
                    </div>

                </button>
            `;
        }).join("");

        conversationList.querySelectorAll("[data-conversation]")
            .forEach(button => {
                button.addEventListener("click", () => {
                    openConversation(button.dataset.conversation);
                });
            });
    }

    // OPEN CONVERSATION
    function openConversation(contactId) {

        const contact = contacts.find(item => item.id === contactId);

        if (!contact) return;

        activeContactId = contactId;

        welcomeScreen.classList.add("hidden");
        activeChat.classList.remove("hidden");

        chatName.textContent = contact.name;
        chatAvatar.textContent = contact.initial;
        chatStatus.textContent = "Local demo conversation";

        showView("messages");

        renderMessages();
        renderConversationList();

        messageInput.focus();
    }

    // DISPLAY MESSAGES
    function renderMessages() {

        const messages = conversations[activeContactId] || [];

        if (messages.length === 0) {
            messagesArea.innerHTML = `
                <div style="
                    margin:auto;
                    text-align:center;
                    color:#8493A0;
                    font-size:12px;
                    line-height:2;
                ">
                    <div style="font-size:30px;">✦</div>
                    <strong>Start something meaningful.</strong>
                    <p>Send your first message to begin.</p>
                </div>
            `;
            return;
        }

        messagesArea.innerHTML = messages.map(message => {

            const mine = message.sender === "me";

            return `
                <div style="
                    display:flex;
                    justify-content:${mine ? "flex-end" : "flex-start"};
                ">
                    <div style="
                        max-width:75%;
                        padding:12px 15px;
                        border-radius:14px;
                        background:${mine ? "#168AC5" : "#EAF2F7"};
                        color:${mine ? "white" : "#15191E"};
                        font-size:12px;
                        line-height:1.6;
                        overflow-wrap:anywhere;
                    ">
                        ${escapeHTML(message.text)}

                        <div style="
                            font-size:9px;
                            opacity:0.7;
                            text-align:right;
                            margin-top:6px;
                        ">
                            ${escapeHTML(message.time)}
                        </div>
                    </div>
                </div>
            `;
        }).join("");

        messagesArea.scrollTop = messagesArea.scrollHeight;
    }

    // SEND MESSAGE
    function sendMessage() {

        const text = messageInput.value.trim();

        if (!text || !activeContactId) return;

        const now = new Date();

        const message = {
            text,
            sender: "me",
            time: now.toLocaleTimeString([], {
                hour: "2-digit",
                minute: "2-digit"
            })
        };

        if (!conversations[activeContactId]) {
            conversations[activeContactId] = [];
        }

        conversations[activeContactId].push(message);

        totalMessages++;

        saveData();

        messageInput.value = "";

        renderMessages();
        renderConversationList();
        updateStatistics();
    }

    document.getElementById("send-btn")
        .addEventListener("click", sendMessage);

    messageInput.addEventListener("keydown", event => {
        if (event.key === "Enter") {
            sendMessage();
        }
    });

    // KEYBOARD SHORTCUT
    document.addEventListener("keydown", event => {

        if (event.key === "Escape") {
            closeContactModal();
        }

        if (
            (event.ctrlKey || event.metaKey) &&
            event.key.toLowerCase() === "k"
        ) {
            event.preventDefault();
            openContactModal();
        }
    });

    // INITIALIZE APPLICATION
    loadData();

    renderContacts();
    renderConversationList();
    updateStatistics();

    console.log("GedBarh initialized successfully.");

});
