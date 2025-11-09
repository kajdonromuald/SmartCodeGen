// Firebase konfigurációs változók (feltételezve, hogy definiálva vannak a környezetben)
const appId = typeof __app_id !== 'undefined' ? __app_id : 'default-app-id';
const firebaseConfig = typeof __firebase_config !== 'undefined' ? JSON.parse(__firebase_config) : null;
const initialAuthToken = typeof __initial_auth_token !== 'undefined' ? __initial_auth_token : null;

// Firebase importok (HTML fájlban <script type="module"> blokkban)
// import { initializeApp } from "https://www.gstatic.com/firebasejs/11.6.1/firebase-app.js";
// import { getAuth, signInAnonymously, signInWithCustomToken, onAuthStateChanged } from "https://www.gstatic.com/firebasejs/11.6.1/firebase-auth.js";
// import { getFirestore, doc, getDoc, addDoc, onSnapshot, collection, query, orderBy, where, serverTimestamp } from "https://www.gstatic.com/firebasejs/11.6.1/firebase-firestore.js";

let app, db, auth, userId = null;
let currentConversationId = null;

// Segédfüggvény a Firebase inicializálásához és az autentikációhoz
async function initializeFirebase() {
    if (!firebaseConfig) {
        console.error("Firebase config is missing.");
        return;
    }

    try {
        // Feltételezve, hogy a fenti importok a HTML-ben szerepelnek
        app = firebase.initializeApp(firebaseConfig);
        db = firebase.getFirestore(app);
        auth = firebase.getAuth(app);
        firebase.setLogLevel('debug'); // Hibakereséshez

        if (initialAuthToken) {
            await firebase.signInWithCustomToken(auth, initialAuthToken);
        } else {
            await firebase.signInAnonymously(auth);
        }

        firebase.onAuthStateChanged(auth, (user) => {
            if (user) {
                userId = user.uid;
                console.log("Authenticated User ID:", userId);
                loadConversations();
            } else {
                console.log("No user signed in. Using anonymous ID.");
                userId = crypto.randomUUID(); // Anonim azonosító, ha nincs bejelentkezve
                loadConversations();
            }
        });
    } catch (error) {
        console.error("Firebase initialization or authentication failed:", error);
    }
}

// *** ÚJ, MEGBÍZHATÓ MÁSOLÁSI LOGIKA ***
function copyCodeToClipboard(code, copyButton) {
    const success = () => {
        copyButton.innerHTML = '<i class="fas fa-check"></i> Másolva!';
        copyButton.disabled = true;
        setTimeout(() => {
            copyButton.innerHTML = '<i class="fas fa-copy"></i> Másolás';
            copyButton.disabled = false;
        }, 2000);
    };

    const fallbackCopy = (text) => {
        const tempTextarea = document.createElement('textarea');
        tempTextarea.value = text;
        // Stílus, hogy ne befolyásolja a layoutot és ne görgessen
        tempTextarea.style.position = 'fixed'; 
        tempTextarea.style.opacity = '0';
        document.body.appendChild(tempTextarea);
        tempTextarea.select();
        try {
            // document.execCommand('copy') - elavult, de univerzális fallback
            document.execCommand('copy');
            success();
        } catch (err) {
            console.error('Fallback másolás sikertelen:', err);
            // Egyedi UI értesítés használata az alert() helyett
            showNotification('A másolás sikertelen. Kérjük, próbálja újra!', 'error');
        }
        document.body.removeChild(tempTextarea);
    };

    // 1. Megpróbáljuk a modern API-val (ha támogatott és engedélyezett)
    if (navigator.clipboard) {
        navigator.clipboard.writeText(code).then(success).catch(() => {
            // Ha a modern API valamiért nem engedélyezi, átváltunk a fallbackre
            fallbackCopy(code);
        });
    } else {
        // 2. Ha a modern API nem támogatott, közvetlenül a fallback-re váltunk
        fallbackCopy(code);
    }
}

// Értesítés megjelenítése (alert helyett)
function showNotification(message, type = 'info') {
    const notificationContainer = document.getElementById('notification-container');
    if (!notificationContainer) return;

    const notification = document.createElement('div');
    notification.className = `p-4 mb-3 rounded-lg shadow-lg text-white font-medium ${type === 'error' ? 'bg-red-500' : 'bg-green-500'}`;
    notification.textContent = message;

    notificationContainer.appendChild(notification);
    
    // Automatikus eltüntetés
    setTimeout(() => {
        notification.remove();
    }, 3000);
}

// Beszélgetések betöltése Firestore-ból
function loadConversations() {
    if (!userId || !db) return;

    const conversationsList = document.getElementById('conversations-list');
    conversationsList.innerHTML = ''; // Töröljük a régieket

    // Lekérdezzük a felhasználó beszélgetéseit
    // Helyes path: /artifacts/{appId}/users/{userId}/conversations
    const q = firebase.query(
        firebase.collection(db, `artifacts/${appId}/users/${userId}/conversations`),
        firebase.orderBy('lastUpdated', 'desc') // Rendezzük az utolsó frissítés szerint
    );

    // onSnapshot a valós idejű frissítéshez
    firebase.onSnapshot(q, (snapshot) => {
        conversationsList.innerHTML = ''; // Töröljük a listát a frissítés előtt
        if (snapshot.empty) {
            conversationsList.innerHTML = '<li class="no-conversations-message text-gray-400 text-sm p-2">Még nincsenek beszélgetéseid.</li>';
            return;
        }

        snapshot.forEach((doc) => {
            const data = doc.data();
            const title = data.title || (data.messages && data.messages.length > 0 ? data.messages[0].text.substring(0, 30) + '...' : 'Új beszélgetés');

            const li = document.createElement('li');
            li.className = `conversation-item p-2 rounded-lg cursor-pointer hover:bg-gray-700 flex justify-between items-center ${doc.id === currentConversationId ? 'bg-gray-700' : 'bg-gray-800'}`;
            li.dataset.conversationId = doc.id;
            li.innerHTML = `
                <span class="conversation-title truncate">${title}</span>
                <button class="delete-conversation-button text-gray-400 hover:text-red-500 p-1" data-conversation-id="${doc.id}">
                    <i class="fas fa-trash"></i>
                </button>
            `;
            li.addEventListener('click', () => loadChat(doc.id));
            li.querySelector('.delete-conversation-button').addEventListener('click', handleDeleteClick);
            conversationsList.appendChild(li);
        });
    }, (error) => {
        console.error("Error loading conversations:", error);
    });
}

// Beszélgetés betöltése
function loadChat(conversationId) {
    if (!userId || !db) return;
    currentConversationId = conversationId;
    const chatBox = document.getElementById('chat-box');
    chatBox.innerHTML = '<div class="typing-indicator text-center py-4">Beszélgetés betöltése...</div>';

    // Frissítjük a lista kiemelését
    document.querySelectorAll('.conversation-item').forEach(item => {
        item.classList.remove('bg-gray-700');
        item.classList.add('bg-gray-800');
        if (item.dataset.conversationId === conversationId) {
            item.classList.add('bg-gray-700');
            item.classList.remove('bg-gray-800');
        }
    });

    const docRef = firebase.doc(db, `artifacts/${appId}/users/${userId}/conversations`, conversationId);
    
    firebase.onSnapshot(docRef, (docSnap) => {
        if (docSnap.exists()) {
            const data = docSnap.data();
            renderMessages(data.messages || []);
        } else {
            showNotification("A beszélgetés nem található.", 'error');
            newChat();
        }
    }, (error) => {
        console.error("Error loading chat messages:", error);150151152153154155156157158159160161162163164165166167168169170171172173174175176177178179180181182$0
    });
}

// Üzenetek megjelenítése a chat dobozban
function renderMessages(messages) {
    const chatBox = document.getElementById('chat-box');
    chatBox.innerHTML = '';
    
    messages.forEach(msg => {
        const messageElement = createMessageElement(msg.role, msg.text);
        chatBox.appendChild(messageElement);
    });

    // Frissítjük a másolási gombok eseménykezelőit
    attachCopyButtonListeners(chatBox);
    
    // Scrollozzunk az aljára
    chatBox.scrollTop = chatBox.scrollHeight;
}

// Üzenet DOM elem létrehozása
function createMessageElement(role, text) {
    const messageElement = document.createElement('div');
    const roleClass = role === 'user' ? 'user-message' : 'ai-text-message';
    messageElement.className = `chat-message ${roleClass}`;
    
    // Fontos: textContent helyett innerHTML, hogy a kódblokkok (HTML) megjelenjenek
    messageElement.innerHTML = text; 
    
    return messageElement;
}

// Másolási gombok eseménykezelőinek hozzárendelése
function attachCopyButtonListeners(container) {
    // Ezt a függvényt hívjuk meg a renderMessages és a sendMessage után
    container.querySelectorAll('.code-block-container').forEach(block => {
        const preElement = block.querySelector('pre');
        const copyButton = block.querySelector('.copy-button');
        
        if (copyButton && preElement) {
            // Ellenőrizzük, hogy van-e már listener, hogy ne adjuk hozzá többször
            if (!copyButton.hasAttribute('data-listener-added')) {
                copyButton.addEventListener('click', (e) => {
                    e.preventDefault();
                    const code = preElement.textContent.trim();
                    // *** AZ ÚJ FÜGGVÉNY HÍVÁSA ***
                    copyCodeToClipboard(code, copyButton);
                });
                copyButton.setAttribute('data-listener-added', 'true');
            }
        }
    });
}

// Új beszélgetés indítása
function newChat() {
    currentConversationId = null;
    const chatBox = document.getElementById('chat-box');
    chatBox.innerHTML = '';
    const welcomeMessage = createMessageElement('bot', '🤖 Üdvözöllek a SmartCodeGen rendszerben! Miben segíthetek?');
    chatBox.appendChild(welcomeMessage);
    
    // Frissítjük a lista kiemelését (egyik elem sincs kiválasztva)
    document.querySelectorAll('.conversation-item').forEach(item => {
        item.classList.remove('bg-gray-700');
        item.classList.add('bg-gray-800');
    });
}

// Beszélgetés törlése
function handleDeleteClick(event) {
    event.stopPropagation();
    const conversationIdToDelete = event.currentTarget.dataset.conversationId;
    
    // Egyedi UI megerősítés kérése (nincs alert())
    const confirmed = confirm('Biztosan törölni szeretnéd ezt a beszélgetést?'); 

    if (confirmed) {
        if (!userId || !db) {
            showNotification("Hiba: A Firestore nem inicializált.", 'error');
            return;
        }

        const docRef = firebase.doc(db, `artifacts/${appId}/users/${userId}/conversations`, conversationIdToDelete);
        
        firebase.deleteDoc(docRef).then(() => {
            showNotification("Beszélgetés sikeresen törölve.", 'info');
            if (currentConversationId === conversationIdToDelete) {
                newChat();
            }
        }).catch((error) => {
            showNotification(`Hiba a törlés során: ${error.message}`, 'error');
            console.error("Error removing document: ", error);
        });
    }
}


// Üzenet küldése (ezt kell hívni az űrlap submit eseményén)
async function sendMessage(event) {
    event.preventDefault();

    const input = document.getElementById('user-input');
    const message = input.value.trim();

    if (message === '') return;

    const chatBox = document.getElementById('chat-box');

    // 1. Felhasználói üzenet megjelenítése
    const userMessageElement = createMessageElement('user', message);
    chatBox.appendChild(userMessageElement);

    // 2. Bot üzenet és töltésjelző
    const botMessageElement = createMessageElement('bot', '<span class="typing-indicator">🤖 Dolgozom a válaszon...</span>');
    chatBox.appendChild(botMessageElement);

    chatBox.scrollTop = chatBox.scrollHeight;
    input.value = '';

    try {
        // 3. Adatok előkészítése a Firestore-hoz
        let messages = [];
        if (currentConversationId) {
            // Ha van aktív beszélgetés, betöltjük az előzményeket
            const docRef = firebase.doc(db, `artifacts/${appId}/users/${userId}/conversations`, currentConversationId);
            const docSnap = await firebase.getDoc(docRef);
            if (docSnap.exists()) {
                messages = docSnap.data().messages || [];
            }
        }
        
        // Hozzáadjuk az új felhasználói üzenetet
        messages.push({ role: 'user', text: message });

        // 4. API hívás (szimuláció - valóságban itt lenne a fetch a generatív modell felé)
        const botResponseText = await simulateApiCall(message);

        // 5. Bot válasz hozzáadása az előzményekhez
        messages.push({ role: 'bot', text: botResponseText });

        // 6. Firestore mentés/frissítés
        if (currentConversationId) {
            // Frissítés
            const docRef = firebase.doc(db, `artifacts/${appId}/users/${userId}/conversations`, currentConversationId);
            await firebase.updateDoc(docRef, { 
                messages: messages,
                lastUpdated: firebase.serverTimestamp(),
                title: messages[0].text.substring(0, 30) + (messages[0].text.length > 30 ? '...' : '')
            });
        } else {
            // Új beszélgetés létrehozása
            const collectionRef = firebase.collection(db, `artifacts/${appId}/users/${userId}/conversations`);
            const newDocRef = await firebase.addDoc(collectionRef, {
                messages: messages,
                createdAt: firebase.serverTimestamp(),
                lastUpdated: firebase.serverTimestamp(),
                title: message.substring(0, 30) + (message.length > 30 ? '...' : '')
            });
            currentConversationId = newDocRef.id;
        }

        // A loadChat/onSnapshot gondoskodik a megjelenítésről, de itt is frissíthetjük a gyorsaság kedvéért
        // Ha onSnapshot van, nem kell külön megjelenítés itt. Csak jelzi a chatboxnak a frissítést.
        
    } catch (error) {
        botMessageElement.innerHTML = `<span class="text-red-500">❌ Hiba történt: ${error.message}</span>`;
        chatBox.scrollTop = chatBox.scrollHeight;
        console.error("Error during sendMessage process:", error);
    }
}

// Szimulált API hívás (Cseréld le a valódi fetch-re a generatív API felé!)
async function simulateApiCall(userPrompt) {
    // Késleltetés szimulálása
    await new Promise(resolve => setTimeout(resolve, 1500));

    // A válaszban a kódblokknak meg kell felelnie a CSS/JS struktúrának!
    const botMessage = `
        Köszönöm a kérdésedet: "${userPrompt.substring(0, 50)}...". Itt van a kért kódblokk.
        
        <div class="code-block-container">
            <div class="code-header">
                <span class="language-name">javascript: puskazo.js</span>
                <button class="copy-button"><i class="fas fa-copy"></i> Másolás</button>
            </div>
            <pre><code>// Ez a kód blokk már a javított másolási funkciót használja.
function szamologep(a, b, muvelet) {
    if (muvelet === '+') {
        return a + b;
    } else if (muvelet === '-') {
        return a - b;
    }
    return 0;
}

console.log(szamologep(10, 5, '+'));</code></pre>
        </div>

        <p>Remélem, ezzel már gond nélkül tudod másolni a kódot a vágólapra! Kérlek, próbáld ki!</p>
    `;
    return botMessage;
}


// *** Eseménykezelők hozzáadása a DOMContentLoaded után ***
document.addEventListener('DOMContentLoaded', () => {
    // 0. Kezdeti Firebase inicializálás
    initializeFirebase();
    
    // 1. Hamburger menü (oldalsáv) funkcionalitás
    const menuToggle = document.getElementById('menu-toggle');
    const sidebar = document.querySelector('.sidebar');
    
    if (menuToggle && sidebar) {
        menuToggle.addEventListener('click', (event) => {
            event.stopPropagation();
            sidebar.classList.toggle('show');
        });

        // Kattintás az oldalsávon kívülre
        document.addEventListener('click', (event) => {
            if (!sidebar.contains(event.target) && !menuToggle.contains(event.target) && sidebar.classList.contains('show')) {
                sidebar.classList.remove('show');
            }
        });
    }

    // 2. Üzenetküldő űrlap eseménykezelője
    const chatForm = document.getElementById('chat-form');
    if (chatForm) {
        chatForm.addEventListener('submit', sendMessage);
    }

    // 3. Enter billentyű eseménykezelő a beviteli mezőn
    const userInput = document.getElementById('user-input');
    if (userInput) {
        userInput.addEventListener('keydown', function(event) {
            // Automatikus magasság állítás a beviteli mezőn (opcionális)
            this.style.height = 'auto';
            this.style.height = (this.scrollHeight) + 'px';

            if (event.key === 'Enter' && !event.shiftKey) {
                event.preventDefault();
                sendMessage(event);
                // Visszaállítjuk a kezdeti magasságot küldés után
                this.style.height = 'auto';
            }
        });
    }

    // 4. Új beszélgetés indítása
    const newChatButton = document.getElementById('new-chat-button');
    if (newChatButton) {
        newChatButton.addEventListener('click', () => {
            // UI megerősítés (confirm helyett)
            const confirmed = confirm('Biztosan új beszélgetést szeretnél kezdeni?');
            if (confirmed) {
                newChat();
            }
        });
    }
    
    // 5. Másolási gombok eseménykezelőinek hozzárendelése a kezdeti/demo elemekhez
    const chatBox = document.getElementById('chat-box');
    if (chatBox) {
        attachCopyButtonListeners(chatBox);
    }
});