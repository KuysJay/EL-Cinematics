// This script should be loaded after script.js and movies.js

document.addEventListener('DOMContentLoaded', () => {
    // Get the movie ID from the URL
    const params = new URLSearchParams(window.location.search);
    const movieId = parseInt(params.get('id'));

    // Load movies from localStorage (populated by script.js)
    const allMovies = JSON.parse(localStorage.getItem('movies'));

    if (!movieId || !allMovies) {
        document.body.innerHTML = '<h1>Movie not found or data is missing.</h1><a href="index.html">Go back home</a>';
        return;
    }

    const movie = allMovies.find(m => m.id === movieId);

    if (!movie) {
        document.body.innerHTML = '<h1>Movie not found.</h1><a href="index.html">Go back home</a>';
        return;
    }

    // --- Populate the page with movie data ---

    // 1. Set the page title
    document.title = `${movie.title} - Wilsen Cinematics`;

    // 2. Populate header and poster
    document.getElementById('movie-category-title').textContent = movie.category;
    const posterImg = document.getElementById('movie-poster');
    posterImg.src = movie.poster;
    posterImg.alt = movie.title;

    // 3. Populate main details
    document.getElementById('movie-title').textContent = movie.title;
    
    const movieInfoDiv = document.getElementById('movie-info');
    let infoHTML = '';

    if (movie.rating) {
        infoHTML += `<p><span class="rating-label">MTRCB Rating:</span> <span class="rating">${movie.rating}</span></p>`;
    }
    if (movie.genre) {
        infoHTML += `<p><strong>Genre:</strong> ${movie.genre}</p>`;
    }
    if (movie.director) {
        infoHTML += `<p><strong>Director:</strong> ${movie.director}</p>`;
    }
    if (movie.cast) {
        infoHTML += `<p><strong>Cast:</strong> ${movie.cast}</p>`;
    }
    if (movie.synopsis) {
        infoHTML += `<p>${movie.synopsis}</p>`;
    }

    // Add trailer link if available
    if (movie.trailerUrl) {
        infoHTML += `
            <a href="#" class="trailer-link" id="openTrailer">
                <svg fill="red" height="16" width="16" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-1 14.5v-9l6 4.5-6 4.5z"/></svg>
                See Trailer
            </a>
        `;
    }
    
    movieInfoDiv.innerHTML = infoHTML;

    // 4. Configure trailer modal
    const trailerModal = document.getElementById('trailerModal');
    if (movie.trailerUrl && trailerModal) {
        document.getElementById('trailer-modal-title').textContent = movie.title;
        const trailerIframe = document.querySelector('#trailer-video-container iframe');
        trailerIframe.src = movie.trailerUrl;

        // The global script.js has logic for opening/closing the modal,
        // but we need to ensure the open button exists before adding a listener.
        const openTrailerBtn = document.getElementById('openTrailer');
        if (openTrailerBtn) {
            const closeBtn = trailerModal.querySelector(".close");
            const stopVideo = () => {
                const originalSrc = trailerIframe.src;
                trailerIframe.src = '';
                trailerIframe.src = originalSrc;
            };

            openTrailerBtn.addEventListener("click", function (e) {
                e.preventDefault();
                trailerModal.style.display = "block";
            });

            closeBtn.addEventListener("click", function () {
                trailerModal.style.display = "none";
                stopVideo();
            });

            window.addEventListener("click", function (e) {
                if (e.target === trailerModal) {
                    trailerModal.style.display = "none";
                    stopVideo();
                }
            });
        }
    }

    // 5. Configure booking button
    const goToSeatingBtn = document.getElementById('goToSeatingBtn');
    if (goToSeatingBtn) {
        goToSeatingBtn.dataset.movie = movie.title;
        // Hide booking options for 'Coming Soon' movies
        if (movie.category === 'Coming Soon') {
            document.getElementById('dateDropdown').style.display = 'none';
            document.getElementById('formatDropdown').style.display = 'none';
            document.getElementById('timeDropdown').style.display = 'none';
            document.getElementById('cinemaDropdown').style.display = 'none';
            goToSeatingBtn.textContent = 'Coming Soon';
            goToSeatingBtn.disabled = true;
            goToSeatingBtn.style.backgroundColor = '#555';
            goToSeatingBtn.style.cursor = 'not-allowed';
        }
    }
});