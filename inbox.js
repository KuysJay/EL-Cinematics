document.addEventListener('DOMContentLoaded', () => {
    const loggedInUser = localStorage.getItem('loggedInUser');
    const isAdmin = localStorage.getItem('isAdmin') === 'true';

    // Redirect if not a logged-in user
    if (!loggedInUser || isAdmin) {
        alert('You must be logged in as a customer to view this page.');
        window.location.href = 'form.html';
        return;
    }

    const threadsContainer = document.getElementById('messageThreadsContainer');
    const noMessagesDiv = document.getElementById('noMessages');
    const allMessages = JSON.parse(localStorage.getItem('contactMessages')) || [];

    // Filter messages for the current user
    const userMessages = allMessages.filter(msg => msg.username === loggedInUser);

    if (userMessages.length === 0) {
        noMessagesDiv.style.display = 'block';
        return;
    }

    // Sort by most recent message date
    userMessages.sort((a, b) => new Date(b.date) - new Date(a.date));

    userMessages.forEach(msg => {
        const threadElement = document.createElement('div');
        threadElement.className = 'message-thread';
        threadElement.dataset.messageId = msg.id;

        const lastReply = msg.replies && msg.replies.length > 0 ? msg.replies[msg.replies.length - 1] : null;
        const lastActivityDate = lastReply ? new Date(lastReply.timestamp) : new Date(msg.date);

        threadElement.innerHTML = `
            <div class="thread-summary">
                <div>
                    <h4>${msg.subject}</h4>
                    <p>Last activity: ${lastActivityDate.toLocaleString()}</p>
                </div>
                <span class="status status-${msg.status.toLowerCase()}">${msg.status}</span>
            </div>
            <div class="thread-conversation">
                <div class="message-item user-message">
                    <div class="meta">From You on ${new Date(msg.date).toLocaleString()}</div>
                    ${msg.message.replace(/\n/g, '<br>')}
                </div>
                ${(msg.replies || []).map(reply => `
                    <div class="message-item ${reply.from === 'admin' ? 'admin-reply' : 'user-message'}">
                        <div class="meta">From ${reply.from === 'admin' ? 'Admin' : 'You'} on ${new Date(reply.timestamp).toLocaleString()}</div>
                        ${reply.text.replace(/\n/g, '<br>')}
                    </div>
                `).join('')}
            </div>
        `;
        threadsContainer.appendChild(threadElement);
    });

    // Add click event to toggle conversation view
    threadsContainer.addEventListener('click', (e) => {
        const thread = e.target.closest('.message-thread');
        if (thread) {
            const conversation = thread.querySelector('.thread-conversation');
            if (conversation) {
                // Close all other conversations
                document.querySelectorAll('.thread-conversation').forEach(conv => {
                    if (conv !== conversation) {
                        conv.style.display = 'none';
                    }
                });
                // Toggle the clicked one
                conversation.style.display = conversation.style.display === 'block' ? 'none' : 'block';

                // --- NEW: Mark message as read on open ---
                if (conversation.style.display === 'block') {
                    const messageId = parseInt(thread.dataset.messageId);
                    const messageIndex = allMessages.findIndex(m => m.id === messageId);

                    if (messageIndex > -1 && (allMessages[messageIndex].status === 'Replied' || allMessages[messageIndex].status === 'New')) {
                        // Change status to 'Read' to signify the user has seen the reply.
                        allMessages[messageIndex].status = 'Read';
                        localStorage.setItem('contactMessages', JSON.stringify(allMessages));

                        // Update the status badge in the UI without a page reload
                        const statusBadge = thread.querySelector('.status');
                        if (statusBadge) {
                            statusBadge.textContent = 'Read';
                            statusBadge.className = 'status status-read';
                        }

                        // --- NEW: Update header badge in real-time ---
                        const inboxLink = document.querySelector('.profile-dropdown a[href="inbox.html"]');
                        if (inboxLink) {
                            const unreadCount = allMessages.filter(m => m.username === loggedInUser && m.status === 'Replied').length;
                            const existingBadge = inboxLink.querySelector('.notification-badge');

                            if (unreadCount > 0) {
                                if (existingBadge) {
                                    existingBadge.textContent = unreadCount > 9 ? '9+' : unreadCount;
                                }
                                // If no badge exists, script.js will handle it on next load. This just updates an existing one.
                            } else if (existingBadge) {
                                existingBadge.remove(); // Remove badge if count is zero
                            }
                        }
                    }
                }
            }
        }
    });
});