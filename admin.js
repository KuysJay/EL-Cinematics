document.addEventListener('DOMContentLoaded', () => {
    // --- Reliable Data Loading (MUST RUN FIRST) ---
    // This ensures that if localStorage is empty, it's populated from the source `initialMovies` array (from movies.js).
    if (!localStorage.getItem('movies') && typeof initialMovies !== 'undefined') {
        localStorage.setItem('movies', JSON.stringify(initialMovies));
    }

    // --- Authentication Check ---
    if (localStorage.getItem('isAdmin') !== 'true') {
        alert('Access Denied. You are not authorized to view this page.');
        window.location.href = 'form.html';
        return;
    }

    // --- ONE-TIME DATA MIGRATION SCRIPT ---
    // This script ensures all existing users have a 'registeredOn' date.
    // It's safe to run multiple times but only acts on users missing the date.
    (() => {
        let allUsers = JSON.parse(localStorage.getItem('users')) || [];
        let wasUpdated = false;
        allUsers.forEach(user => {
            if (!user.registeredOn) {
                user.registeredOn = new Date().toISOString(); // Assign the current date as a default
                wasUpdated = true;
            }
        });
        if (wasUpdated) {
            localStorage.setItem('users', JSON.stringify(allUsers));
        }

        // Ensure admin user exists with default picture
        let adminUser = allUsers.find(u => u.username === 'admin');
        if (!adminUser) {
            allUsers.push({
                username: 'admin',
                password: 'admin123', // Be cautious with hardcoded passwords
                profilePicture: 'poster/default-avatar.png',
                registeredOn: new Date().toISOString()
            });
            localStorage.setItem('users', JSON.stringify(allUsers));
        }
    })();

    // --- NEW: Monthly Data State ---
    const yearSelector = document.getElementById('yearSelector');
    const monthSelector = document.getElementById('monthSelector');
    let selectedYear, selectedMonth;

    let movies = JSON.parse(localStorage.getItem('movies')) || [];
    // --- Message Management State ---
    let messages = JSON.parse(localStorage.getItem('contactMessages')) || [];

    // --- Featured Movie State ---
    let featuredMovieId = JSON.parse(localStorage.getItem('featuredMovieId')) || null;

    // --- Pagination State ---
    let currentPage = 1;
    const moviesPerPage = 5;
    let sortState = { key: null, direction: 'asc' };

    // --- Message Pagination State ---
    let currentMessagePage = 1;
    const messagesPerPage = 10;
    let messageSortState = { key: null, direction: 'asc' };

    // --- Booking Management State ---
    let allBookings = [];
    let currentBookingPage = 1;
    const bookingsPerPage = 10;

    // --- User Management State ---
    let users = [];
    let currentUserPage = 1;
    const usersPerPage = 10;
    let userSortState = { key: null, direction: 'asc' };

    // --- Admin Cancel Booking State ---
    const adminCancelBookingModal = document.getElementById('adminCancelBookingModal');
    const adminCancelConfirmBtn = document.getElementById('adminCancelConfirmBtn');
    const adminCancelAbortBtn = document.getElementById('adminCancelAbortBtn');
    let adminBookingToCancel = null;

    const saveMovies = () => {
        localStorage.setItem('movies', JSON.stringify(movies));
    };

    const saveMessages = () => {
        localStorage.setItem('contactMessages', JSON.stringify(messages));
    };

    const saveFeaturedMovie = () => {
        localStorage.setItem('featuredMovieId', JSON.stringify(featuredMovieId));
    };

    // --- DOM Elements ---
    const logoutBtn = document.getElementById('logoutBtn');
    const addMovieBtn = document.getElementById('addMovieBtn');
    const movieList = document.getElementById('movieList').querySelector('tbody');
    const tableHeader = document.getElementById('movieList').querySelector('thead');
    const modal = document.getElementById('movieModal');
    const modalTitle = document.getElementById('modalTitle');
    const closeBtn = document.querySelector('.close-btn');
    const movieForm = document.getElementById('movieForm');
    const movieIdInput = document.getElementById('movieId');
    const movieTitleInput = document.getElementById('movieTitle');
    const moviePosterInput = document.getElementById('moviePoster');
    const movieBannerInput = document.getElementById('movieBanner');
    const movieCategoryInput = document.getElementById('movieCategory');
    const movieSynopsisInput = document.getElementById('movieSynopsis');
    const movieGenreInput = document.getElementById('movieGenre');
    const movieDirectorInput = document.getElementById('movieDirector');
    const movieCastInput = document.getElementById('movieCast');
    const movieRatingInput = document.getElementById('movieRating');
    const movieTrailerInput = document.getElementById('movieTrailer');
    const adminSearchInput = document.getElementById('adminSearchInput');
    const movieCategoryFilter = document.getElementById('movieCategoryFilter');
    const prevPageBtn = document.getElementById('prevPageBtn');
    const nextPageBtn = document.getElementById('nextPageBtn');
    const pageInfo = document.getElementById('pageInfo');
    const deleteModal = document.getElementById('deleteModal');
    const confirmDeleteBtn = document.getElementById('confirmDeleteBtn');
    const cancelDeleteBtn = document.getElementById('cancelDeleteBtn');
    let movieToDeleteId = null;

    // --- Message DOM Elements ---
    const messageListBody = document.getElementById('messageList').querySelector('tbody');
    const messageTableHeader = document.getElementById('messageList').querySelector('thead');
    const messageSearchInput = document.getElementById('messageSearchInput');
    const prevMessagePageBtn = document.getElementById('prevMessagePageBtn');
    const nextMessagePageBtn = document.getElementById('nextMessagePageBtn');
    const messagePageInfo = document.getElementById('messagePageInfo');
    const messageViewModal = document.getElementById('messageModal');
    const closeMessageViewBtn = document.querySelector('.close-message-btn');
    const messageDetailsDiv = document.getElementById('messageDetails');
    const messageReplyText = document.getElementById('messageReplyText');
    const sendMessageReplyBtn = document.getElementById('sendMessageReplyBtn');
    let messageToViewId = null;

    // --- User Management DOM Elements ---
    const userListBody = document.getElementById('userList').querySelector('tbody');
    const userTableHeader = document.getElementById('userList').querySelector('thead');
    const userSearchInput = document.getElementById('userSearchInput');
    const prevUserPageBtn = document.getElementById('prevUserPageBtn');
    const nextUserPageBtn = document.getElementById('nextUserPageBtn');
    const userPageInfo = document.getElementById('userPageInfo');
    const deleteUserModal = document.getElementById('deleteUserModal');
    const confirmUserDeleteBtn = document.getElementById('confirmUserDeleteBtn');
    const cancelUserDeleteBtn = document.getElementById('cancelUserDeleteBtn');
    let userToDeleteUsername = null;
    const userBookingHistoryModal = document.getElementById('userBookingHistoryModal');
    const userBookingHistoryTitle = document.getElementById('userBookingHistoryTitle');
    const userBookingHistoryContent = document.getElementById('userBookingHistoryContent');
    const closeUserHistoryBtn = document.querySelector('.close-user-history-btn');

    // --- Dashboard DOM Elements ---
    const totalMoviesStat = document.getElementById('totalMoviesStat');
    const newMessagesStat = document.getElementById('newMessagesStat');
    const totalRevenueStat = document.getElementById('totalRevenueStat');
    const totalUsersStat = document.getElementById('totalUsersStat');

    // --- Chart Instances ---
    let moviesByCategoryChart = null;
    let messagesByDayChart = null;
    let revenueByMovieChart = null;
    let mostActiveUsersChart = null;
    let viewersByMovieChart = null;
    let salesByDayOfWeekChart = null;

    // --- Booking DOM Elements ---
    const bookingListBody = document.getElementById('bookingList').querySelector('tbody');
    const bookingSearchInput = document.getElementById('bookingSearchInput');
    const bookingPrevPageBtn = document.getElementById('prevBookingPageBtn');
    const bookingNextPageBtn = document.getElementById('nextBookingPageBtn');
    const bookingPageInfo = document.getElementById('bookingPageInfo');

    const exportBookingsCsvBtn = document.getElementById('exportBookingsCsvBtn');
    // --- Booking Verification Modal Elements ---
    const verifyBookingsBtn = document.getElementById('verifyBookingsBtn');
    const pendingBookingCountBadge = document.getElementById('pendingBookingCount');
    const bookingVerificationContent = document.getElementById('bookingVerificationContent');
    const verificationSearchInput = document.getElementById('verificationSearchInput');
    const closeVerificationModalBtn = document.querySelector('.close-verification-modal-btn');

    // --- NEW: Export CSV Modal Elements ---
    const exportCsvModal = document.getElementById('exportCsvModal');
    const confirmExportCsvBtn = document.getElementById('confirmExportCsvBtn');
    const cancelExportCsvBtn = document.getElementById('cancelExportCsvBtn');

    // --- Toast Notification Function ---
    const showToast = (message, type = 'success') => {
        const toast = document.getElementById('toast-notification');
        if (!toast) return;

        toast.textContent = message;
        toast.className = type === 'error' ? 'error' : '';
        toast.classList.add('show');

        setTimeout(() => {
            toast.classList.remove('show');
        }, 3000);
    };

    // --- NEW: Monthly Data Functions ---
    const populateDateSelectors = () => {
        const currentYear = new Date().getFullYear();
        const currentMonth = new Date().getMonth();

        // Dynamically find the earliest registration year
        const allUsers = JSON.parse(localStorage.getItem('users')) || [];
        const firstYear = allUsers.reduce((minYear, user) => {
            const userYear = user.registeredOn ? new Date(user.registeredOn).getFullYear() : currentYear;
            return Math.min(minYear, userYear);
        }, currentYear);

        // Populate years from the earliest user registration up to the current year
        for (let year = firstYear; year <= currentYear; year++) {
            const option = document.createElement('option');
            option.value = year;
            option.textContent = year;
            yearSelector.appendChild(option);
        }

        yearSelector.value = currentYear;
        monthSelector.value = currentMonth;

        selectedYear = yearSelector.value;
        selectedMonth = monthSelector.value;
    };

    const handleDateChange = () => {
        selectedYear = yearSelector.value;
        selectedMonth = monthSelector.value;

        // Disable future months in the current year
        const currentYear = new Date().getFullYear();
        const currentMonth = new Date().getMonth();
        for (let i = 0; i < monthSelector.options.length; i++) {
            const monthOption = monthSelector.options[i];
            monthOption.disabled = (selectedYear == currentYear && i > currentMonth);
        }

        initializeAllData(); // Reload all data for the new month/year
    };

    // --- Functions ---
    const renderMovies = (moviesToRender) => {
        movieList.innerHTML = ''; // Clear existing rows

        // Calculate booking counts for all movies being rendered
        const bookingCounts = moviesToRender.reduce((acc, movie) => {
            const count = allBookings.filter(b => b.title === movie.title).length;
            acc[movie.id] = count;
            return acc;
        }, {});


        const startIndex = (currentPage - 1) * moviesPerPage;
        const endIndex = startIndex + moviesPerPage;
        const paginatedMovies = moviesToRender.slice(startIndex, endIndex);

        if (paginatedMovies.length === 0 && moviesToRender.length > 0) {
            // If the current page is empty but there are movies, go to the last page
            currentPage = Math.ceil(moviesToRender.length / moviesPerPage);
            renderMovies(moviesToRender); // Re-render
            return;
        }

        if (paginatedMovies.length === 0) {
            movieList.innerHTML = '<tr><td colspan="6">No movies found.</td></tr>';
        } else {
            const movieRowsHtml = paginatedMovies.map(movie => {
                const isFeatured = movie.id === featuredMovieId;
                const bookingsCount = bookingCounts[movie.id] || 0;
                return `
                    <tr draggable="true" data-movie-id="${movie.id}">
                        <td class="drag-handle">⠿</td>
                        <td class="poster-cell"><img src="${movie.poster}" alt="${movie.title}"></td>
                        <td>${movie.title}</td>
                        <td>${movie.category}</td>
                        <td>${bookingsCount}</td>
                        <td class="actions-cell">
                            <button class="edit-btn" data-id="${movie.id}" title="Edit Movie">Edit</button>
                            <button class="delete-btn" data-id="${movie.id}" title="Delete Movie">Delete</button>
                            <button class="feature-btn ${isFeatured ? 'featured' : ''}" data-id="${movie.id}" title="Toggle Featured Status">${isFeatured ? 'Featured' : 'Feature'}</button>
                        </td>
                    </tr>
                `;
            }).join('');
            movieList.innerHTML = movieRowsHtml;
        }
        setupPagination(moviesToRender);
    };

    const setupPagination = (moviesToPaginate) => {
        const totalPages = Math.ceil(moviesToPaginate.length / moviesPerPage);
        pageInfo.textContent = `Page ${currentPage} of ${totalPages || 1}`;

        prevPageBtn.disabled = currentPage === 1;
        nextPageBtn.disabled = currentPage >= totalPages;
    };

    const openModal = (movie = null) => {
        movieForm.reset();
        if (movie) {
            modalTitle.textContent = 'Edit Movie';
            movieIdInput.value = movie.id;
            movieTitleInput.value = movie.title;
            moviePosterInput.value = movie.poster;
            movieBannerInput.value = movie.bannerImage || '';
            movieCategoryInput.value = movie.category;
            movieSynopsisInput.value = movie.synopsis || '';
            movieGenreInput.value = movie.genre || '';
            movieDirectorInput.value = movie.director || '';
            movieCastInput.value = movie.cast || '';
            movieRatingInput.value = movie.rating || '';
            movieTrailerInput.value = movie.trailerUrl || '';
        } else {
            modalTitle.textContent = 'Add New Movie';
            movieIdInput.value = '';
        }
        modal.style.display = 'block';
    };

    const closeModal = () => {
        modal.style.display = 'none';
    };

    const closeDeleteModal = () => {
        movieToDeleteId = null;
        deleteModal.style.display = 'none';
    };

    const handleFormSubmit = (e) => {
        e.preventDefault();
        const id = movieIdInput.value;
        const trailerUrl = movieTrailerInput.value.trim();

        // --- YouTube URL Validation ---
        if (trailerUrl) { // Only validate if a URL is provided
            // This regex matches the standard YouTube embed URL, allowing for optional query parameters.
            const youtubeEmbedRegex = /^https:\/\/www\.youtube\.com\/embed\/[a-zA-Z0-9_-]+(\?.*)?$/;
            if (!youtubeEmbedRegex.test(trailerUrl)) {
                alert('Invalid YouTube Embed URL. Please use the format: https://www.youtube.com/embed/VIDEO_ID');
                return; // Stop form submission
            }
        }

        const movieData = {
            title: movieTitleInput.value,
            poster: moviePosterInput.value,
            bannerImage: movieBannerInput.value,
            category: movieCategoryInput.value,
            synopsis: movieSynopsisInput.value,
            genre: movieGenreInput.value,
            director: movieDirectorInput.value,
            cast: movieCastInput.value,
            rating: movieRatingInput.value,
            trailerUrl: trailerUrl,
        };

        if (id) {
            // Edit existing movie
            const index = movies.findIndex(m => m.id == id);
            movies[index] = { ...movies[index], ...movieData };
        } else {
            // Add new movie
            // Use reduce to safely find the highest existing ID and add 1
            movieData.id = (movies.reduce((maxId, movie) => Math.max(movie.id, maxId), 0)) + 1;
            movieData.url = `movie-details.html?id=${movieData.id}`; // Auto-generate the URL
            movies.push(movieData);
        }

        saveMovies();
        currentPage = 1; // Go to first page after add/edit
        updateView();
        closeModal();
    };

    const filterMovies = () => {
        const query = adminSearchInput.value.toLowerCase().trim();
        const category = movieCategoryFilter.value;

        let filteredMovies = movies;

        if (query) {
            filteredMovies = filteredMovies.filter(movie =>
                movie.title.toLowerCase().includes(query) ||
                movie.category.toLowerCase().includes(query)
            );
        }
        if (category) {
            filteredMovies = filteredMovies.filter(movie => movie.category === category);
        }
        return filteredMovies;
    };

    const updateSortHeaders = () => {
        document.querySelectorAll('th.sortable').forEach(th => {
            th.classList.remove('sort-asc', 'sort-desc');
            if (th.dataset.sort === sortState.key) {
                th.classList.add(sortState.direction === 'asc' ? 'sort-asc' : 'sort-desc');
            }
        });
    };

    const updateView = () => {
        const filtered = filterMovies();
        if (sortState.key) {
            const direction = sortState.direction === 'asc' ? 1 : -1;
            if (sortState.key === 'bookings') {
                // Numeric sort for bookings
                filtered.sort((a, b) => {
                    const bookingsA = allBookings.filter(bk => bk.title === a.title).length;
                    const bookingsB = allBookings.filter(bk => bk.title === b.title).length;
                    return (bookingsA - bookingsB) * direction;
                });
            } else {
                // Existing string sort for title and category
                filtered.sort((a, b) => a[sortState.key].localeCompare(b[sortState.key]) * direction);
            }
        }
        renderMovies(filtered);
        updateDashboard();
    };

    const handleActions = (e) => {
        const target = e.target;
        const id = target.dataset.id;

        if (target.classList.contains('edit-btn')) {
            const movieToEdit = movies.find(m => m.id == id);
            openModal(movieToEdit);
        }

        if (target.classList.contains('feature-btn')) {
            const movieId = parseInt(target.dataset.id);
            if (featuredMovieId === movieId) {
                featuredMovieId = null; // Unfeature
            } else {
                featuredMovieId = movieId; // Feature
            }
            saveFeaturedMovie();
            updateView();
        }

        if (target.classList.contains('delete-btn')) {
            movieToDeleteId = parseInt(id);
            deleteModal.style.display = 'block';
        }
    };

    const deleteMovie = () => {
        if (!movieToDeleteId) return;

        if (featuredMovieId === movieToDeleteId) {
            featuredMovieId = null;
            saveFeaturedMovie();
        }
        movies = movies.filter(m => m.id !== movieToDeleteId);
        saveMovies();

        // Check if current page is now empty and adjust
        const filtered = filterMovies();
        const totalPages = Math.ceil(filtered.length / moviesPerPage);
        if (currentPage > totalPages) {
            currentPage = totalPages || 1;
        }

        updateView();
        closeDeleteModal();
    };

    const handleSort = (e) => {
        const target = e.target;
        if (!target.classList.contains('sortable')) return;

        const sortKey = target.dataset.sort;

        if (sortState.key === sortKey) {
            sortState.direction = sortState.direction === 'asc' ? 'desc' : 'asc';
        } else {
            sortState.key = sortKey;
            sortState.direction = 'asc';
        }
        currentPage = 1;
        updateView();
        updateSortHeaders();
    };

    // --- Drag and Drop Reordering ---
    let draggedItemId = null;

    movieList.addEventListener('dragstart', e => {
        const row = e.target.closest('tr[draggable="true"]');
        if (row) {
            draggedItemId = parseInt(row.dataset.movieId);
            e.dataTransfer.effectAllowed = 'move';
            // Add a small delay to allow the browser to render the drag image
            setTimeout(() => {
                row.classList.add('dragging');
            }, 0);
        }
    });

    movieList.addEventListener('dragend', e => {
        const row = e.target.closest('tr[draggable="true"]');
        if (row) {
            row.classList.remove('dragging');
        }
        // Clean up any remaining drag-over classes
        document.querySelectorAll('.drag-over').forEach(el => el.classList.remove('drag-over'));
    });

    movieList.addEventListener('dragover', e => {
        e.preventDefault();
        const targetRow = e.target.closest('tr[draggable="true"]');
        if (targetRow && parseInt(targetRow.dataset.movieId) !== draggedItemId) {
            // Remove from other elements to ensure only one is highlighted
            document.querySelectorAll('.drag-over').forEach(el => el.classList.remove('drag-over'));
            targetRow.classList.add('drag-over');
        }
    });

    movieList.addEventListener('dragleave', e => {
        const targetRow = e.target.closest('tr[draggable="true"]');
        if (targetRow) {
            targetRow.classList.remove('drag-over');
        }
    });

    movieList.addEventListener('drop', e => {
        e.preventDefault();
        const targetRow = e.target.closest('tr[draggable="true"]');
        if (targetRow) {
            targetRow.classList.remove('drag-over');
            const targetId = parseInt(targetRow.dataset.movieId);

            if (draggedItemId === null || draggedItemId === targetId) return;

            const draggedIndex = movies.findIndex(m => m.id === draggedItemId);
            const targetIndex = movies.findIndex(m => m.id === targetId);

            if (draggedIndex === -1 || targetIndex === -1) return;
            if (movies[draggedIndex].category !== movies[targetIndex].category) {
                alert("You can only reorder movies within the same category.");
                return;
            }

            const [draggedItem] = movies.splice(draggedIndex, 1);
            const newTargetIndex = movies.findIndex(m => m.id === targetId);
            movies.splice(newTargetIndex, 0, draggedItem);

            saveMovies();
            updateView();
        }
        draggedItemId = null; // Reset after drop
    });

    // --- Message Functions (CRUD) ---
    const renderMessages = (messagesToRender) => {
        messageListBody.innerHTML = ''; // Clear existing rows
        const startIndex = (currentMessagePage - 1) * messagesPerPage;
        const endIndex = startIndex + messagesPerPage;
        const paginatedMessages = messagesToRender.slice(startIndex, endIndex);

        if (paginatedMessages.length === 0 && currentMessagePage === 1) {
            const row = messageListBody.insertRow();
            const cell = row.insertCell();
            cell.colSpan = 6; // Updated colspan for the new column
            cell.textContent = 'No messages found.';
        } else {
            paginatedMessages.forEach(msg => {
                const row = messageListBody.insertRow();
                row.dataset.messageId = msg.id;

                row.insertCell().textContent = msg.fullname;
                row.insertCell().textContent = msg.username || 'Guest'; // Display username, fallback to 'Guest'
                row.insertCell().textContent = msg.subject;
                row.insertCell().textContent = new Date(msg.date).toLocaleString();
                
                const statusCell = row.insertCell();
                const statusSpan = document.createElement('span');
                statusSpan.className = `status status-${msg.status.toLowerCase()}`;
                statusSpan.textContent = msg.status;
                statusCell.appendChild(statusSpan);

                const actionsCell = row.insertCell();
                actionsCell.className = 'actions-cell';

                const viewBtn = document.createElement('button');
                viewBtn.className = 'edit-btn';
                viewBtn.dataset.id = msg.id;
                viewBtn.title = 'View Message';
                viewBtn.textContent = 'View';
                actionsCell.appendChild(viewBtn);
            });
        }
        setupMessagePagination(messagesToRender);
    };

    const setupMessagePagination = (messagesToPaginate) => {
        const totalPages = Math.ceil(messagesToPaginate.length / messagesPerPage);
        messagePageInfo.textContent = `Page ${currentMessagePage} of ${totalPages || 1}`;
        prevMessagePageBtn.disabled = currentMessagePage === 1;
        nextMessagePageBtn.disabled = currentMessagePage >= totalPages;
    };

    const openMessageModal = (messageId) => {
        const msg = messages.find(m => m.id === messageId);
        if (!msg) return;
        if (!msg.replies) msg.replies = []; // Ensure replies array exists
        messageToViewId = messageId;
        messageDetailsDiv.innerHTML = `
            <div class="message-meta">
                <p><strong>From:</strong> ${msg.fullname} (${msg.username || 'Guest'})</p>
                <p><strong>Email:</strong> <a href="mailto:${msg.email}">${msg.email}</a></p>
                <p><strong>Contact No.:</strong> ${msg.contact || 'N/A'}</p>
            </div>
            <div class="message-meta">
                <p><strong>Date:</strong> ${new Date(msg.date).toLocaleString()}</p>
                <p><strong>Branch:</strong> ${msg.branch}</p>
                <p><strong>Subject:</strong> ${msg.subject}</p>
            </div>
        `;

        // Render conversation
        const conversationHtml = `
            <div class="message-bubble user-message">
                <div class="meta">From ${msg.username || 'Guest'} on ${new Date(msg.date).toLocaleString()}</div>
                ${msg.message.replace(/\n/g, '<br>')}
            </div>
            ${msg.replies.map(reply => `
                <div class="message-bubble ${reply.from === 'admin' ? 'admin-reply' : 'user-message'}">
                    <div class="meta">From ${reply.from} on ${new Date(reply.timestamp).toLocaleString()}</div>
                    ${reply.text.replace(/\n/g, '<br>')}
                </div>
            `).join('')}
        `;
        document.getElementById('messageConversation').innerHTML = conversationHtml;
        messageViewModal.style.display = 'block';

        if (msg.status === 'New') {
            const index = messages.findIndex(m => m.id === messageId);
            if (index > -1) {
                messages[index].status = 'New';
                saveMessages();
                updateMessageView();
            }
        }
    };

    const closeMessageModal = () => {
        messageReplyText.value = ''; // Clear textarea on close
        messageToViewId = null;
        messageViewModal.style.display = 'none';
    };

    const handleSendReply = () => {
        const replyText = messageReplyText.value.trim();
        if (!replyText || !messageToViewId) return;

        const messageIndex = messages.findIndex(m => m.id === messageToViewId);
        if (messageIndex > -1) {
            const newReply = {
                from: 'admin',
                text: replyText,
                timestamp: Date.now()
            };
            messages[messageIndex].replies.push(newReply);
            messages[messageIndex].status = 'Replied';
            saveMessages();

            // Refresh the modal to show the new reply
            openMessageModal(messageToViewId);
            messageReplyText.value = ''; // Clear the input
            updateMessageView(); // Update the main table view
        }
    };

    const filterMessages = () => {
        const query = messageSearchInput.value.toLowerCase().trim();
        if (query) {
            return messages.filter(msg =>
                msg.fullname.toLowerCase().includes(query) ||
                (msg.username && msg.username.toLowerCase().includes(query)) || // Search by username
                msg.subject.toLowerCase().includes(query) ||
                msg.email.toLowerCase().includes(query)
            );
        }
        return messages;
    };

    const updateMessageSortHeaders = () => {
        document.querySelectorAll('th.sortable[data-sort-msg]').forEach(th => {
            th.classList.remove('sort-asc', 'sort-desc');
            if (th.dataset.sortMsg === messageSortState.key) {
                th.classList.add(messageSortState.direction === 'asc' ? 'sort-asc' : 'sort-desc');
            }
        });
    };

    const updateMessageView = () => {
        let filtered = filterMessages();

        // Apply the monthly filter to the messages list
        filtered = filtered.filter(msg => {
            const msgDate = new Date(msg.date);
            return msgDate.getFullYear() == selectedYear && msgDate.getMonth() == selectedMonth;
        });

        if (messageSortState.key) {
            const direction = messageSortState.direction === 'asc' ? 1 : -1;
            if (messageSortState.key === 'date') {
                 filtered.sort((a, b) => (new Date(b.date) - new Date(a.date)) * direction);
            } else {
                 filtered.sort((a, b) => (a[messageSortState.key] || '').localeCompare(b[messageSortState.key] || '') * direction);
            }
        } else {
            filtered.sort((a, b) => new Date(b.date) - new Date(a.date));
        }
        renderMessages(filtered);
        updateDashboard();
    };

    const handleMessageActions = (e) => {
        const target = e.target;
        const id = parseInt(target.dataset.id);

        if (target.classList.contains('edit-btn')) {
            openMessageModal(id);
        }
    };

    const handleMessageSort = (e) => {
        const target = e.target.closest('th.sortable[data-sort-msg]');
        if (!target) return;
        const sortKey = target.dataset.sortMsg;

        if (messageSortState.key === sortKey) {
            messageSortState.direction = messageSortState.direction === 'asc' ? 'desc' : 'asc';
        } else {
            messageSortState.key = sortKey;
            messageSortState.direction = 'asc';
        }
        currentMessagePage = 1;
        updateMessageView();
        updateMessageSortHeaders();
    };

    // --- Booking Functions ---
    const loadAllBookings = () => {
        const monthKey = `${selectedYear}-${String(parseInt(selectedMonth) + 1).padStart(2, '0')}`;
        allBookings = [];
        for (let i = 0; i < localStorage.length; i++) {
            const key = localStorage.key(i);
            if (key.startsWith('bookings_')) {
                const username = key.replace('bookings_', '');
                const userHistory = JSON.parse(localStorage.getItem(key)) || [];
                // NEW: Filter bookings by the selected month and year
                const monthlyBookings = userHistory.filter(booking => {
                    const bookingDate = new Date(booking.bookingTimestamp);
                    return bookingDate.getFullYear() == selectedYear && bookingDate.getMonth() == selectedMonth;
                });
                monthlyBookings.forEach(booking => {
                    allBookings.push({ ...booking, username });
                });
            }
        }
        allBookings.sort((a, b) => (b.bookingTimestamp || b.bookingId) - (a.bookingTimestamp || a.bookingId));
    };

    const renderAllBookings = () => {
        const query = bookingSearchInput.value.toLowerCase().trim();
        const filteredBookings = allBookings.filter(b => 
            b.username.toLowerCase().includes(query) ||
            b.title.toLowerCase().includes(query)
        );

        const startIndex = (currentBookingPage - 1) * bookingsPerPage;
        const endIndex = startIndex + bookingsPerPage;
        const paginatedBookings = filteredBookings.slice(startIndex, endIndex);

        bookingListBody.innerHTML = '';
        if (paginatedBookings.length === 0) {
            const row = bookingListBody.insertRow();
            const cell = row.insertCell();
            cell.colSpan = 6; // Username, Title, Date, Seats, Status, Price
            cell.textContent = 'No bookings found.';
        } else {
            paginatedBookings.forEach(booking => {
                let status = booking.status || 'Confirmed';
                let rowClass = '';

                // Time-based status logic
                if (status === 'Confirmed' || status === 'Pending Payment') {
                    const fiveMinutesInMs = 5 * 60 * 1000;

                    const showtimeStart = new Date(`${booking.date} ${booking.time}`).getTime();
                    const showtimeEnd = showtimeStart + fiveMinutesInMs; // 5 minutes after showtime starts
                    const now = Date.now();

                    if (status === 'Confirmed' && now >= showtimeEnd) {
                        status = 'Done';
                    }
                } else if (status === 'Cancelled') {
                    rowClass = 'cancelled-booking';
                } else if (status === 'Approved') { // Handle old 'Approved' status for display
                    status = 'Confirmed';
                }

                const row = bookingListBody.insertRow();
                if (rowClass) row.className = rowClass;
                row.insertCell().textContent = booking.username;
                row.insertCell().textContent = booking.title;
                row.insertCell().textContent = `${booking.date} at ${booking.time}`;
                row.insertCell().textContent = booking.seats.join(', ');

                const statusCell = row.insertCell();
                const statusSpan = document.createElement('span');
                statusSpan.className = `status status-${status.toLowerCase().replace(/\s+/g, '-')}`;
                statusSpan.textContent = status;
                statusCell.appendChild(statusSpan);

                row.insertCell().textContent = booking.totalPrice;
            });
        }
        setupBookingPagination(filteredBookings);
    };

    const setupBookingPagination = (bookingsToPaginate) => {
        const totalPages = Math.ceil(bookingsToPaginate.length / bookingsPerPage);
        bookingPageInfo.textContent = `Page ${currentBookingPage} of ${totalPages || 1}`;

        bookingPrevPageBtn.disabled = currentBookingPage === 1;
        bookingNextPageBtn.disabled = currentBookingPage >= totalPages;
    };

    const renderVerificationModalContent = () => {
        const query = verificationSearchInput.value.toLowerCase().trim();
        const pendingBookings = allBookings.filter(b =>
            b.status === 'Pending Payment' &&
            (b.username.toLowerCase().includes(query) || 
             b.title.toLowerCase().includes(query) ||
             (b.bookingId && b.bookingId.toLowerCase().includes(query)))
        );

        const totalPending = allBookings.filter(b => b.status === 'Pending Payment').length;

        if (totalPending === 0) {
            bookingVerificationContent.innerHTML = '<p style="text-align: center; padding: 20px;">There are no bookings pending payment.</p>';
        } else if (pendingBookings.length === 0) {
            bookingVerificationContent.innerHTML = '<p style="text-align: center; padding: 20px;">No pending bookings match your search.</p>';
        }
        else {
            let tableHtml = `
                <table>
                    <thead>
                        <tr>
                            <th>Booking ID</th>
                            <th>User</th>
                            <th>Movie</th>
                            <th>Price</th>
                            <th>Seats</th>
                            <th>Actions</th>
                        </tr>
                    </thead>
                    <tbody>
            `;

            pendingBookings.forEach(booking => {
                tableHtml += `
                    <tr data-booking-id="${booking.bookingId}" data-username="${booking.username}">
                        <td>${booking.bookingId}</td>
                        <td>${booking.username}</td>
                        <td>${booking.title}</td>
                        <td>₱${booking.totalPrice}</td>
                        <td>${booking.seats.join(', ')}</td>
                        <td class="actions-cell">
                            <button class="confirm-booking-btn" style="background-color: #2ecc71;">Accept</button>
                            <button class="decline-booking-btn delete-btn">Decline</button>
                        </td>
                    </tr>
                `;
            });

            tableHtml += `</tbody></table>`;
            bookingVerificationContent.innerHTML = tableHtml;
        }
    };

    const openBookingVerificationModal = () => {
        // Clear previous search and render fresh
        verificationSearchInput.value = '';
        renderVerificationModalContent();
        bookingVerificationModal.style.display = 'block';
    };

    const closeBookingVerificationModal = () => {
        bookingVerificationModal.style.display = 'none';
    };

    const handleVerificationAction = (e) => {
        const target = e.target;
        const row = target.closest('tr');
        if (!row) return;

        const bookingId = row.dataset.bookingId;
        const username = row.dataset.username;
        const newStatus = target.classList.contains('confirm-booking-btn') ? 'Confirmed' : 'Cancelled'; // Keep cancel logic for future use if needed

        const historyKey = `bookings_${username}`;
        let userHistory = JSON.parse(localStorage.getItem(historyKey)) || [];
        const bookingIndex = userHistory.findIndex(b => b.bookingId === bookingId);

        if (bookingIndex > -1) {
            userHistory[bookingIndex].status = newStatus;
            localStorage.setItem(historyKey, JSON.stringify(userHistory));

            // If declined, release the seats
            if (newStatus === 'Cancelled') {
                const bookingToCancel = userHistory[bookingIndex];
                const { title, date, time, cinema, seats } = bookingToCancel;
                const reservationKey = `reservations_${title}_${date}_${time}_${cinema}`;
                let currentReservations = JSON.parse(localStorage.getItem(reservationKey)) || [];
                // The seats in booking are like 'A01', 'B05'. The reservations are {seatId: 'A01', ...}
                const updatedReservations = currentReservations.filter(res => !seats.includes(res.seatId));
                localStorage.setItem(reservationKey, JSON.stringify(updatedReservations));
            }

            // Remove the row from the modal view
            row.remove();

            // Refresh main data and views
            loadAllBookings();
            updateBookingView();
            updateDashboard();
        }
    };

    const updateBookingView = () => {
        // For now, this just re-renders. Sorting could be added later.
        renderAllBookings();
    };

    const exportBookingsToCsv = () => {
        if (allBookings.length === 0) {
            showToast('No booking data to export.', 'error');
            return;
        }
    
        const headers = [
            'Booking ID',
            'Username',
            'Movie Title',
            'Show Date',
            'Show Time',
            'Seats',
            'Total Price (PHP)',
            'Status',
            'Date Booked'
        ];
    
        // Function to safely format a cell for CSV
        const escapeCsvCell = (cell) => {
            if (cell === undefined || cell === null) return '';
            const cellStr = String(cell);
            // If the cell contains a comma, a double quote, or a newline, enclose it in double quotes
            if (cellStr.includes(',') || cellStr.includes('"') || cellStr.includes('\n')) {
                // Escape existing double quotes by doubling them
                return `"${cellStr.replace(/"/g, '""')}"`;
            }
            return cellStr;
        };
    
        const csvRows = allBookings.map(booking => {
            const row = [
                booking.bookingId,
                booking.username,
                booking.title,
                booking.date,
                booking.time,
                booking.seats.join('; '), // Use semicolon to be safer inside a cell
                booking.totalPrice,
                booking.status || 'Confirmed',
                new Date(booking.bookingTimestamp).toLocaleString()
            ];
            return row.map(escapeCsvCell).join(',');
        });
    
        const csvContent = [headers.join(','), ...csvRows].join('\n');
        const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' }); // Added BOM for Excel compatibility
        const link = document.createElement('a');
        const url = URL.createObjectURL(blob);
        link.setAttribute('href', url);
        link.setAttribute('download', `el-cinematics-bookings_${new Date().toISOString().split('T')[0]}.csv`);
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);

        // Show confirmation toast and close modal
        showToast('Downloading bookings as CSV...');
    };
    // --- User Management Functions ---
    const loadUsers = () => {
        const allUsers = JSON.parse(localStorage.getItem('users')) || [];
        // Filter out admin and ensure every user has a status
        users = allUsers
            .filter(u => u.username !== 'admin')
            .map(u => ({ ...u, status: u.status || 'active' })); // Default to 'active'
    };

    const renderUsers = (usersToRender) => {
        userListBody.innerHTML = '';
        const startIndex = (currentUserPage - 1) * usersPerPage;
        const endIndex = startIndex + usersPerPage;
        const paginatedUsers = usersToRender.slice(startIndex, endIndex);

        if (paginatedUsers.length === 0) {
            userListBody.innerHTML = '<tr><td colspan="5">No users found.</td></tr>';
        } else {
            paginatedUsers.forEach(user => {
                const userBookings = JSON.parse(localStorage.getItem(`bookings_${user.username}`)) || [];
                const row = userListBody.insertRow();
                if (user.status === 'banned') {
                    row.className = 'banned-user';
                }

                row.insertCell().textContent = user.username;
                row.insertCell().textContent = userBookings.length;

                const registeredDateCell = row.insertCell();
                registeredDateCell.textContent = user.registeredOn ? new Date(user.registeredOn).toLocaleDateString() : 'N/A';
                
                const statusCell = row.insertCell();
                const statusSpan = document.createElement('span');
                statusSpan.className = `status status-${user.status}`;
                statusSpan.textContent = user.status.charAt(0).toUpperCase() + user.status.slice(1);
                statusCell.appendChild(statusSpan);

                const actionsCell = row.insertCell();
                actionsCell.className = 'actions-cell';

                const banBtn = document.createElement('button');
                const historyBtn = document.createElement('button');
                historyBtn.className = 'view-history-btn';
                historyBtn.textContent = 'History';
                historyBtn.title = "View User's Booking History";
                historyBtn.dataset.username = user.username;
                actionsCell.appendChild(historyBtn);

                const isBanned = user.status === 'banned';
                banBtn.className = isBanned ? 'unban-btn' : 'ban-btn';
                banBtn.textContent = isBanned ? 'Unban' : 'Ban';
                banBtn.title = isBanned ? 'Unban User' : 'Ban User';
                banBtn.dataset.username = user.username;
                actionsCell.appendChild(banBtn);

                const deleteBtn = document.createElement('button');
                deleteBtn.className = 'delete-btn';
                deleteBtn.textContent = 'Delete';
                deleteBtn.title = 'Delete User';
                deleteBtn.dataset.username = user.username;
                actionsCell.appendChild(deleteBtn);
            });
        }
        setupUserPagination(usersToRender);
    };

    const setupUserPagination = (usersToPaginate) => {
        const totalPages = Math.ceil(usersToPaginate.length / usersPerPage);
        userPageInfo.textContent = `Page ${currentUserPage} of ${totalPages || 1}`;
        prevUserPageBtn.disabled = currentUserPage === 1;
        nextUserPageBtn.disabled = currentUserPage >= totalPages;
    };

    const filterUsers = () => {
        const query = userSearchInput.value.toLowerCase().trim();
        if (query) {
            return users.filter(user => user.username.toLowerCase().includes(query));
        }
        return users;
    };

    const updateUserView = () => {
        let filtered = filterUsers();

        // Augment users with booking counts for sorting
        const usersWithBookingCounts = filtered.map(user => {
            const userBookings = JSON.parse(localStorage.getItem(`bookings_${user.username}`)) || [];
            return { ...user, totalBookings: userBookings.length };
        });

        if (userSortState.key) {
            const direction = userSortState.direction === 'asc' ? 1 : -1;
            usersWithBookingCounts.sort((a, b) => {
                if (userSortState.key === 'username' || userSortState.key === 'status') {
                    return a[userSortState.key].localeCompare(b[userSortState.key]) * direction;
                }
                if (userSortState.key === 'totalBookings') {
                    // Numeric sort
                    return (a.totalBookings - b.totalBookings) * direction;
                }
                if (userSortState.key === 'registeredOn') {
                    // Date sort (new Date() handles null/undefined gracefully)
                    return (new Date(a.registeredOn) - new Date(b.registeredOn)) * direction;
                }
                return 0;
            });
        }
        renderUsers(usersWithBookingCounts);
        updateDashboard(); // Update stats
    };

    const closeDeleteUserModal = () => {
        userToDeleteUsername = null;
        deleteUserModal.style.display = 'none';
    };

    const handleUserActions = (e) => {
        const target = e.target;
        const username = target.dataset.username;
        if (!username) return;

        if (target.classList.contains('delete-btn')) {
            userToDeleteUsername = username;
            deleteUserModal.style.display = 'block';
        }
        if (target.classList.contains('ban-btn') || target.classList.contains('unban-btn')) {
            toggleUserBanStatus(username);
        }
        if (target.classList.contains('view-history-btn')) {
            openUserBookingHistoryModal(username);
        }
    };

    const deleteUser = () => {
        if (!userToDeleteUsername) return;

        let allUsersFromStorage = JSON.parse(localStorage.getItem('users')) || [];
        allUsersFromStorage = allUsersFromStorage.filter(u => u.username !== userToDeleteUsername);
        localStorage.setItem('users', JSON.stringify(allUsersFromStorage));
        localStorage.removeItem(`bookings_${userToDeleteUsername}`);
        loadUsers();
        const filtered = filterUsers();
        const totalPages = Math.ceil(filtered.length / usersPerPage);
        if (currentUserPage > totalPages) { currentUserPage = totalPages || 1; }
        updateUserView();
        closeDeleteUserModal();
    };

    const toggleUserBanStatus = (username) => {
        let allUsersFromStorage = JSON.parse(localStorage.getItem('users')) || [];
        const userIndex = allUsersFromStorage.findIndex(u => u.username === username);

        if (userIndex > -1) {
            const currentStatus = allUsersFromStorage[userIndex].status || 'active';
            allUsersFromStorage[userIndex].status = currentStatus === 'active' ? 'banned' : 'active';
            localStorage.setItem('users', JSON.stringify(allUsersFromStorage));
            
            // Refresh the view
            loadUsers();
            updateUserView();
        }
    };

    const handleUserSort = (e) => {
        const target = e.target.closest('th.sortable[data-sort-user]');
        if (!target) return;

        const sortKey = target.dataset.sortUser;

        if (userSortState.key === sortKey) {
            userSortState.direction = userSortState.direction === 'asc' ? 'desc' : 'asc';
        } else {
            userSortState.key = sortKey;
            userSortState.direction = 'asc';
        }
        currentUserPage = 1;
        updateUserView();
        updateUserSortHeaders();
    };

    const updateUserSortHeaders = () => {
        document.querySelectorAll('#userList th.sortable').forEach(th => {
            th.classList.remove('sort-asc', 'sort-desc');
            if (th.dataset.sortUser === userSortState.key) {
                th.classList.add(userSortState.direction === 'asc' ? 'sort-asc' : 'sort-desc');
            }
        });
    };

    const openUserBookingHistoryModal = (username) => {
        userBookingHistoryTitle.textContent = `Booking History for: ${username}`;
        const historyKey = `bookings_${username}`;
        const userHistory = JSON.parse(localStorage.getItem(historyKey)) || [];

        if (userHistory.length === 0) {
            userBookingHistoryContent.innerHTML = '<p style="text-align: center; padding: 20px;">This user has no booking history.</p>';
        } else {
            // Build a table, sorted by most recent first
            userHistory.sort((a, b) => (b.bookingTimestamp || b.bookingId) - (a.bookingTimestamp || a.bookingId));

            let tableHtml = `
                <table>
                    <thead>
                        <tr>
                            <th>Movie Title</th>
                            <th>Date & Time</th>
                            <th>Seats</th>
                            <th>Status</th>
                            <th>Total Price (PHP)</th>
                            <th>Booking ID</th>
                        </tr>
                    </thead>
                    <tbody>
            `;

            userHistory.forEach(booking => {
                let status = booking.status || 'Confirmed';
                let rowClass = '';

                if (status === 'Confirmed') {
                    const fiveMinutesInMs = 5 * 60 * 1000;
                    const showtimeStart = new Date(`${booking.date} ${booking.time}`).getTime();
                    const showtimeEnd = showtimeStart + fiveMinutesInMs; // 5 minutes after showtime starts
                    const now = Date.now();

                    if (now >= showtimeEnd) status = 'Done';
                } else if (status === 'Cancelled') {
                    rowClass = 'cancelled-booking';
                }

                tableHtml += `
                    <tr class="${rowClass}">
                        <td>${booking.title}</td>
                        <td>${booking.date} at ${booking.time}</td>
                        <td>${booking.seats.join(', ')}</td>
                        <td><span class="status status-${status.toLowerCase()}">${status}</span></td>
                        <td style="text-align: center;">${booking.totalPrice}</td>
                        <td>${booking.bookingId}</td>
                    </tr>
                `;
            });

            tableHtml += `</tbody></table>`;
            userBookingHistoryContent.innerHTML = tableHtml;
        }

        userBookingHistoryModal.style.display = 'block';
    };

    const closeUserBookingHistoryModal = () => {
        userBookingHistoryModal.style.display = 'none';
        userBookingHistoryContent.innerHTML = ''; // Clear content for next time
    };

    // --- Dashboard & Chart Functions ---
    const updateDashboardStats = () => {
        totalMoviesStat.textContent = movies.length;
        // Get the currently filtered messages from the message view
        const currentlyDisplayedMessages = messages.filter(m => {
            const msgDate = new Date(m.date);
            return msgDate.getFullYear() == selectedYear &&
                   msgDate.getMonth() == selectedMonth;
        }).filter(m => filterMessages().includes(m)); // Apply search filter

        newMessagesStat.textContent = currentlyDisplayedMessages.length; // This is correct as it's monthly

        // Calculate the end of the selected month for comparison
        const endOfSelectedMonth = new Date(selectedYear, parseInt(selectedMonth) + 1, 0, 23, 59, 59);

        // Count users who registered on or before the end of the selected month
        const cumulativeUsers = users.filter(user => {
            return user.registeredOn && new Date(user.registeredOn) <= endOfSelectedMonth;
        }).length;

        // Update the "Total Users" stat card
        totalUsersStat.textContent = cumulativeUsers;
        // Calculate and display total revenue
        const totalRevenue = allBookings.reduce((sum, booking) => {
            const status = booking.status || 'Confirmed';
            // Only add to revenue if the booking is confirmed or has been completed
            if (status === 'Confirmed' || status === 'Done') {
                return sum + parseFloat(booking.totalPrice || 0);
            }
            return sum;
        }, 0);

        if (totalRevenueStat) {
            totalRevenueStat.textContent = `₱${totalRevenue.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
        }
    };

    const renderRevenueByMovieChart = () => {
        const chartEl = document.getElementById('revenueByMovieChart');
        if (!chartEl) return;
        const ctx = chartEl.getContext('2d');

        const revenueByMovie = allBookings.reduce((acc, booking) => {
            const title = booking.title;
            const price = parseFloat(booking.totalPrice || 0);
            if (!acc[title]) {
                acc[title] = 0;
            }
            acc[title] += price;
            return acc;
        }, {});

        // Sort movies by revenue and take the top 10 for a cleaner chart
        const sortedMovies = Object.entries(revenueByMovie)
            .sort(([, revenueA], [, revenueB]) => revenueB - revenueA)
            .slice(0, 10);

        const labels = sortedMovies.map(([title]) => title);
        const data = sortedMovies.map(([, revenue]) => revenue);

        if (revenueByMovieChart) {
            revenueByMovieChart.destroy();
        }

        revenueByMovieChart = new Chart(ctx, {
            type: 'bar',
            data: {
                labels: labels,
                datasets: [{
                    label: 'Total Revenue',
                    data: data,
                    backgroundColor: 'rgba(244, 67, 54, 0.7)',
                    borderColor: 'rgba(244, 67, 54, 1)',
                    borderWidth: 1
                }]
            },
            options: {
                indexAxis: 'y', // Makes it a horizontal bar chart
                responsive: true,
                scales: {
                    x: { 
                        beginAtZero: true, 
                        ticks: { color: '#f0f0f0', callback: value => '₱' + value.toLocaleString() }, 
                        grid: { color: 'rgba(255, 255, 255, 0.1)' } 
                    },
                    y: { 
                        ticks: { color: '#f0f0f0' }, 
                        grid: { display: false } 
                    }
                },
                plugins: {
                    legend: { display: false },
                    tooltip: {
                        callbacks: { label: context => `Revenue: ₱${context.parsed.x.toLocaleString('en-US', { minimumFractionDigits: 2 })}` }
                    }
                }
            }
        });
    };

    const renderMoviesByCategoryChart = () => {
        const ctx = document.getElementById('moviesByCategoryChart').getContext('2d');
        const categories = {
            'Now Showing': 0,
            'Advance Ticket Selling': 0,
            'Coming Soon': 0
        };

        movies.forEach(movie => {
            if (categories.hasOwnProperty(movie.category)) {
                categories[movie.category]++;
            }
        });

        if (moviesByCategoryChart) {
            moviesByCategoryChart.destroy();
        }

        moviesByCategoryChart = new Chart(ctx, {
            type: 'doughnut',
            data: {
                labels: Object.keys(categories),
                datasets: [{
                    label: 'Movies',
                    data: Object.values(categories),
                    backgroundColor: ['#f44336', '#28a745', '#007bff'],
                    borderColor: '#242424',
                    borderWidth: 2
                }]
            },
            options: {
                responsive: true,
                plugins: {
                    legend: {
                        position: 'top',
                        labels: { color: '#f0f0f0' }
                    }
                }
            }
        });
    };

    const renderMessagesByDayChart = () => {
        const chartEl = document.getElementById('messagesByDayChart');
        if (!chartEl) return;
        const ctx = chartEl.getContext('2d');

        // Determine the number of days in the selected month
        const daysInMonth = new Date(selectedYear, parseInt(selectedMonth) + 1, 0).getDate();

        // Create labels for each day (e.g., "1", "2", ..., "31")
        const labels = Array.from({ length: daysInMonth }, (_, i) => i + 1);
        const data = Array(daysInMonth).fill(0);

        // Filter and count messages for the selected month
        const monthlyMessages = messages.filter(msg => {
            const msgDate = new Date(msg.date);
            return msgDate.getFullYear() == selectedYear && msgDate.getMonth() == selectedMonth;
        });

        monthlyMessages.forEach(msg => {
            const dayOfMonth = new Date(msg.date).getDate(); // 1-31
            data[dayOfMonth - 1]++; // -1 for 0-based array index
        });

        if (messagesByDayChart) {
            messagesByDayChart.destroy();
        }

        messagesByDayChart = new Chart(ctx, {
            type: 'bar', // Reverted to bar chart for a more standard look
            data: {
                labels: labels,
                datasets: [{
                    label: 'Messages Received',
                    data: data,
                    backgroundColor: 'rgba(52, 152, 219, 0.7)', // A slightly transparent solid color
                    borderColor: 'rgba(52, 152, 219, 1)',
                    borderWidth: 1,
                    hoverBackgroundColor: 'rgba(52, 152, 219, 1)', // Solid color on hover
                    borderRadius: 4, // Slightly rounded corners for a modern feel
                }]
            },
            options: {
                responsive: true,
                scales: {
                    y: { beginAtZero: true, ticks: { color: '#f0f0f0', stepSize: 1 }, grid: { color: 'rgba(255, 255, 255, 0.1)' } },
                    x: { 
                        ticks: { color: '#f0f0f0' }, 
                        grid: { display: false },
                        title: { display: true, text: 'Day of the Month', color: '#ccc' }
                    }
                },
                plugins: {
                    legend: { display: false }
                }
            }
        });
    };

    const renderMostActiveUsersChart = () => {
        const chartEl = document.getElementById('mostActiveUsersChart');
        if (!chartEl) return;
        const ctx = chartEl.getContext('2d');

        // Calculate booking count for each user
        const usersWithBookingCounts = users.map(user => {
            const userHistory = JSON.parse(localStorage.getItem(`bookings_${user.username}`)) || [];
            // Filter bookings by the selected month and year
            const monthlyBookings = userHistory.filter(booking => {
                if (!booking.bookingTimestamp) return false;
                const bookingDate = new Date(booking.bookingTimestamp);
                return bookingDate.getFullYear() == selectedYear && bookingDate.getMonth() == selectedMonth;
            });
            return { username: user.username, bookingCount: monthlyBookings.length };
        });

        // Sort by booking count and take the top 10
        const sortedUsers = usersWithBookingCounts
            .sort((a, b) => b.bookingCount - a.bookingCount)
            .slice(0, 10);

        const labels = sortedUsers.map(u => u.username);
        const data = sortedUsers.map(u => u.bookingCount);

        if (mostActiveUsersChart) {
            mostActiveUsersChart.destroy();
        }

        mostActiveUsersChart = new Chart(ctx, {
            type: 'bar',
            data: {
                labels: labels,
                datasets: [{
                    label: 'Total Bookings',
                    data: data,
                    backgroundColor: 'rgba(46, 204, 113, 0.7)',
                    borderColor: 'rgba(46, 204, 113, 1)',
                    borderWidth: 1
                }]
            },
            options: {
                indexAxis: 'y', // Horizontal bar chart
                responsive: true,
                scales: {
                    x: { 
                        beginAtZero: true, 
                        ticks: { color: '#f0f0f0', stepSize: 1 }, 
                        grid: { color: 'rgba(255, 255, 255, 0.1)' } 
                    },
                    y: { ticks: { color: '#f0f0f0' }, grid: { display: false } }
                },
                plugins: {
                    legend: { display: false }
                }
            }
        });
    };

    const renderViewersByMovieChart = () => {
        const chartEl = document.getElementById('viewersByMovieChart');
        if (!chartEl) return;
        const ctx = chartEl.getContext('2d');

        // Calculate viewers (total seats booked) for each movie
        const viewersByMovie = allBookings.reduce((acc, booking) => {
            // Only count confirmed or completed bookings
            const status = booking.status || 'Confirmed';
            if (status !== 'Confirmed' && status !== 'Done') {
                return acc;
            }

            const title = booking.title;
            const seatCount = booking.seats ? booking.seats.length : 0;

            if (!acc[title]) {
                acc[title] = 0;
            }
            acc[title] += seatCount;
            return acc;
        }, {});

        // Sort by viewer count and take the top 10
        const sortedMovies = Object.entries(viewersByMovie)
            .sort(([, viewersA], [, viewersB]) => viewersB - viewersA)
            .slice(0, 10);

        const labels = sortedMovies.map(([title]) => title);
        const data = sortedMovies.map(([, viewers]) => viewers);

        if (viewersByMovieChart) {
            viewersByMovieChart.destroy();
        }

        viewersByMovieChart = new Chart(ctx, {
            type: 'bar',
            data: {
                labels: labels,
                datasets: [{
                    label: 'Total Viewers (Tickets Sold)',
                    data: data,
                    backgroundColor: 'rgba(155, 89, 182, 0.7)', // A nice purple
                    borderColor: 'rgba(155, 89, 182, 1)',
                    borderWidth: 1
                }]
            },
            options: {
                indexAxis: 'y', // Horizontal bar chart
                responsive: true,
                scales: {
                    x: { beginAtZero: true, ticks: { color: '#f0f0f0', stepSize: 1 }, grid: { color: 'rgba(255, 255, 255, 0.1)' } },
                    y: { ticks: { color: '#f0f0f0' }, grid: { display: false } }
                },
                plugins: { legend: { display: false } }
            }
        });
    };

    const renderSalesByDayOfWeekChart = () => {
        const chartEl = document.getElementById('salesByDayOfWeekChart');
        if (!chartEl) return;
        const ctx = chartEl.getContext('2d');

        const labels = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
        const data = Array(7).fill(0);

        allBookings.forEach(booking => {
            const status = booking.status || 'Confirmed';
            if ((status === 'Confirmed' || status === 'Done') && booking.bookingTimestamp) {
                const dayOfWeek = new Date(booking.bookingTimestamp).getDay(); // 0 = Sunday, 6 = Saturday
                data[dayOfWeek] += booking.seats.length; // Count each seat as a ticket sale
            }
        });

        if (salesByDayOfWeekChart) {
            salesByDayOfWeekChart.destroy();
        }

        salesByDayOfWeekChart = new Chart(ctx, {
            type: 'line',
            data: { labels: labels, datasets: [{ label: 'Tickets Sold', data: data, backgroundColor: 'rgba(230, 126, 34, 0.5)', borderColor: 'rgba(230, 126, 34, 1)', borderWidth: 2, pointBackgroundColor: '#fff', tension: 0.3, fill: true }] },
            options: { responsive: true, scales: { y: { beginAtZero: true, ticks: { color: '#f0f0f0', stepSize: 5 }, grid: { color: 'rgba(255, 255, 255, 0.1)' } }, x: { ticks: { color: '#f0f0f0' }, grid: { display: false } } }, plugins: { legend: { display: false } } }
        });
    };

    const initializeAllData = () => {
        loadAllBookings();
        loadUsers(); // Users are not monthly, but some stats depend on bookings
        updateView();
        updateMessageView();
        updateBookingView();
        updateUserView();
    };

    const updateDashboard = () => {
        updateDashboardStats();
        renderMoviesByCategoryChart();
        renderMessagesByDayChart();
        renderRevenueByMovieChart();
        renderMostActiveUsersChart();
        renderViewersByMovieChart();
        renderSalesByDayOfWeekChart();
    };

    const logout = () => {
        localStorage.removeItem('isAdmin');
        localStorage.removeItem('loggedInUser'); // Also clear the loggedInUser
        window.location.href = 'index.html';
    };

    // --- Event Listeners ---
    yearSelector.addEventListener('change', handleDateChange);
    monthSelector.addEventListener('change', handleDateChange);


    logoutBtn.addEventListener('click', logout);
    addMovieBtn.addEventListener('click', () => openModal());
    closeBtn.addEventListener('click', closeModal);
    window.addEventListener('click', (e) => {
        if (e.target === modal) closeModal(); 
        if (e.target === deleteModal) closeDeleteModal(); 
        if (e.target === messageViewModal) closeMessageModal();
        if (e.target === deleteUserModal) closeDeleteUserModal();
        if (e.target === userBookingHistoryModal) closeUserBookingHistoryModal();
        if (e.target === exportCsvModal) exportCsvModal.style.display = 'none';
        if (e.target === adminCancelBookingModal) {
            if (e.target === bookingVerificationModal) closeBookingVerificationModal();
             adminBookingToCancel = null;
             adminCancelBookingModal.style.display = 'none';
        }
    });
    movieForm.addEventListener('submit', handleFormSubmit);
    movieList.addEventListener('click', handleActions); tableHeader.addEventListener('click', handleSort); cancelDeleteBtn.addEventListener('click', closeDeleteModal);
    confirmDeleteBtn.addEventListener('click', deleteMovie);

    adminSearchInput.addEventListener('input', () => {
        currentPage = 1;
        updateView();
    });

    prevPageBtn.addEventListener('click', () => {
        if (currentPage > 1) {
            currentPage--;
            updateView();
        }
    });

    nextPageBtn.addEventListener('click', () => {
        const filtered = filterMovies();
        const totalPages = Math.ceil(filtered.length / moviesPerPage);
        if (currentPage < totalPages) {
            currentPage++;
            updateView();
        }
    });

    movieCategoryFilter.addEventListener('change', () => {
        currentPage = 1;
        updateView();
    });

    // --- Message Event Listeners ---
    messageListBody.addEventListener('click', handleMessageActions);
    messageTableHeader.addEventListener('click', handleMessageSort);
    messageSearchInput.addEventListener('input', () => {
        currentMessagePage = 1;
        updateMessageView();
    });
    prevMessagePageBtn.addEventListener('click', () => {
        if (currentMessagePage > 1) {
            currentMessagePage--;
            updateMessageView();
        }
    });
    nextMessagePageBtn.addEventListener('click', () => {
        const filtered = filterMessages();
        const totalPages = Math.ceil(filtered.length / messagesPerPage);
        if (currentMessagePage < totalPages) {
            currentMessagePage++;
            updateMessageView();
        }
    });
    closeMessageViewBtn.addEventListener('click', closeMessageModal);
    sendMessageReplyBtn.addEventListener('click', handleSendReply);

    // --- Booking Event Listeners ---
    bookingSearchInput.addEventListener('input', () => {
        currentBookingPage = 1;
        updateBookingView();
    });

    // --- NEW: CSV Export Modal Listeners ---
    exportBookingsCsvBtn.addEventListener('click', () => { exportCsvModal.style.display = 'block'; });
    cancelExportCsvBtn.addEventListener('click', () => { exportCsvModal.style.display = 'none'; });
    confirmExportCsvBtn.addEventListener('click', () => { exportBookingsToCsv(); exportCsvModal.style.display = 'none'; });

    // --- Booking Verification Event Listeners ---
    verifyBookingsBtn.addEventListener('click', openBookingVerificationModal);
    closeVerificationModalBtn.addEventListener('click', closeBookingVerificationModal);

    verificationSearchInput.addEventListener('input', renderVerificationModalContent);
    bookingVerificationContent.addEventListener('click', handleVerificationAction);

    adminCancelConfirmBtn.addEventListener('click', () => {
        if (!adminBookingToCancel) return;

        const { bookingId, username } = adminBookingToCancel;
        const historyKey = `bookings_${username}`;
        let userHistory = JSON.parse(localStorage.getItem(historyKey)) || [];

        const bookingIndex = userHistory.findIndex(b => b.bookingId == bookingId);
        const bookingToCancel = userHistory[bookingIndex];

        if (bookingIndex > -1) {
            userHistory[bookingIndex].status = 'Cancelled';
        }

        localStorage.setItem(historyKey, JSON.stringify(userHistory));

        // Release the seats from the global reservation list
        if (bookingToCancel) {
            const { title, date, time, cinema, seats } = bookingToCancel;
            const reservationKey = `reservations_${title}_${date}_${time}_${cinema}`;
            let currentReservations = JSON.parse(localStorage.getItem(reservationKey)) || [];
            const updatedReservations = currentReservations.filter(res => !seats.includes(res.seatId));
            localStorage.setItem(reservationKey, JSON.stringify(updatedReservations));
        }

        // Refresh data and UI
        loadAllBookings();
        updateBookingView();
        updateDashboard();
        adminBookingToCancel = null;
        adminCancelBookingModal.style.display = 'none';
    });

    bookingPrevPageBtn.addEventListener('click', () => {
        if (currentBookingPage > 1) {
            currentBookingPage--;
            updateBookingView();
        }
    });
    bookingNextPageBtn.addEventListener('click', () => {
        const query = bookingSearchInput.value.toLowerCase().trim();
        const filteredBookings = allBookings.filter(b => 
            b.username.toLowerCase().includes(query) ||
            b.title.toLowerCase().includes(query)
        );
        const totalPages = Math.ceil(filteredBookings.length / bookingsPerPage);
        if (currentBookingPage < totalPages) {
            currentBookingPage++;
            updateBookingView();
        }
    });

    // --- User Management Event Listeners ---
    userListBody.addEventListener('click', handleUserActions);
    userTableHeader.addEventListener('click', handleUserSort);
    userSearchInput.addEventListener('input', () => {
        currentUserPage = 1;
        updateUserView();
    });
    prevUserPageBtn.addEventListener('click', () => {
        if (currentUserPage > 1) {
            currentUserPage--;
            updateUserView();
        }
    });
    nextUserPageBtn.addEventListener('click', () => {
        const filtered = filterUsers();
        const totalPages = Math.ceil(filtered.length / usersPerPage);
        if (currentUserPage < totalPages) {
            currentUserPage++;
            updateUserView();
        }
    });
    confirmUserDeleteBtn.addEventListener('click', deleteUser);
    cancelUserDeleteBtn.addEventListener('click', closeDeleteUserModal);
    closeUserHistoryBtn.addEventListener('click', closeUserBookingHistoryModal);

    // --- Initial Load ---
    populateDateSelectors(); // Set up the date dropdowns first
    initializeAllData(); // Then load all data based on the selected date
});