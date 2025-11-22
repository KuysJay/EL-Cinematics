document.addEventListener('DOMContentLoaded', () => {
    const bookingHistoryContainer = document.getElementById('bookingHistoryContainer');

    const loggedInUser = localStorage.getItem('loggedInUser');
    let users = JSON.parse(localStorage.getItem('users')) || [];
    const user = users.find(u => u.username === loggedInUser);

    // Check if user is logged in, not an admin, AND not banned
    if (!loggedInUser || loggedInUser === 'admin' || (user && user.status === 'banned')) {
        if (user && user.status === 'banned') {
            alert('Your account has been deactivated. Please contact support.');
            localStorage.removeItem('loggedInUser');
            localStorage.removeItem('isAdmin');
        } else {
            alert('You must be logged in as a customer to view this page.');
        }
        window.location.href = 'form.html';
        return;
    }

    const historyKey = `bookings_${loggedInUser}`;
    const userHistory = JSON.parse(localStorage.getItem(historyKey)) || [];

    const renderTickets = () => {
        if (userHistory.length === 0) {
            bookingHistoryContainer.innerHTML = '<p style="text-align: center; color: #888; font-size: 1.2rem; margin-top: 40px;">You have no booking history.</p>';
            return;
        }

        // Sort by most recent booking first
        userHistory.sort((a, b) => (b.bookingTimestamp || 0) - (a.bookingTimestamp || 0));

        let historyHtml = '';
        userHistory.forEach(booking => {
            let status = booking.status || 'Confirmed';
            const canViewTicket = status === 'Confirmed';
            const ticketUrl = `ticket.html?bookingId=${booking.bookingId}&user=${loggedInUser}`;

            // Format the booking timestamp for display
            const bookingDate = booking.bookingTimestamp 
                ? new Date(booking.bookingTimestamp).toLocaleString('en-US', { year: 'numeric', month: 'long', day: 'numeric', hour: '2-digit', minute: '2-digit' })
                : 'N/A';

            historyHtml += `
                <div class="booking-history-card ${status === 'Cancelled' ? 'cancelled' : ''}">
                    <h4>${booking.title}</h4>
                    <p><strong>Show Date:</strong> ${booking.date} at ${booking.time}</p>
                    <p><strong>Cinema:</strong> ${booking.cinema || 'N/A'}</p>
                    <p><strong>Seats:</strong> ${booking.seats.join(', ')}</p>
                    <p><strong>Total Price:</strong> ₱${booking.totalPrice}</p>
                    <p><strong>Booking ID:</strong> ${booking.bookingId}</p>
                    <p><strong>Booked On:</strong> ${bookingDate}</p>
                    <p><strong>Status:</strong> <span class="status-${status.toLowerCase().replace(/\s+/g, '-')}">${status}</span></p>
                    <div class="ticket-actions">
                        ${canViewTicket ? `<a href="${ticketUrl}" class="btn-view-ticket" target="_blank">View Ticket</a>` : ''}
                    </div>
                </div>
            `;
        });
        bookingHistoryContainer.innerHTML = historyHtml;
    };

    // Initial render
    renderTickets();
});