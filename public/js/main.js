// SocialMedia Platform Logic
document.addEventListener('DOMContentLoaded', () => {
    // --- Utilities ---
    
    // Theme Toggle Logic
    const themeToggle = document.getElementById('theme-toggle');
    const currentTheme = localStorage.getItem('theme');

    if (currentTheme) {
        document.documentElement.setAttribute('data-theme', currentTheme);
        updateToggleIcon(currentTheme);
    }

    themeToggle?.addEventListener('click', () => {
        let theme = document.documentElement.getAttribute('data-theme');
        if (theme === 'dark') {
            theme = 'light';
        } else {
            theme = 'dark';
        }
        document.documentElement.setAttribute('data-theme', theme);
        localStorage.setItem('theme', theme);
        updateToggleIcon(theme);
        showToast(`Switched to ${theme} mode`, 'primary');
    });

    function updateToggleIcon(theme) {
        const icon = themeToggle?.querySelector('i');
        if (!icon) return;
        if (theme === 'dark') {
            icon.classList.replace('fa-moon', 'fa-sun');
        } else {
            icon.classList.replace('fa-sun', 'fa-moon');
        }
    }
    
    // Toast Notification System
    const toastElement = document.getElementById('liveToast');
    const toastBody = document.getElementById('toastBody');
    const toast = toastElement ? new bootstrap.Toast(toastElement) : null;

    function showToast(message, type = 'dark') {
        if (!toast) return;
        toastBody.textContent = message;
        toastElement.className = `toast align-items-center text-white bg-${type} border-0`;
        toast.show();
    }

    // Check URL query parameters for feedback messages
    const urlParams = new URLSearchParams(window.location.search);
    const errorParam = urlParams.get('error');
    const successParam = urlParams.get('success');
    if (errorParam) {
        showToast(decodeURIComponent(errorParam), 'danger');
        // Clean up URL parameters so they don't repeat on reload
        window.history.replaceState({}, document.title, window.location.pathname);
    } else if (successParam) {
        showToast(decodeURIComponent(successParam), 'success');
        window.history.replaceState({}, document.title, window.location.pathname);
    }


    // Loading Spinner Toggle
    function toggleLoading(element, isLoading) {
        if (isLoading) {
            element.setAttribute('data-original-content', element.innerHTML);
            element.innerHTML = '<span class="spinner-border spinner-border-sm" role="status" aria-hidden="true"></span>';
            element.disabled = true;
        } else {
            element.innerHTML = element.getAttribute('data-original-content');
            element.disabled = false;
        }
    }

    // --- Like Functionality ---
    const likeButtons = document.querySelectorAll('.btn-like');
    likeButtons.forEach(button => {
        button.addEventListener('click', async function() {
            const postId = this.dataset.postId;
            const heartIcon = this.querySelector('i');
            const likesCountSpan = this.querySelector('.likes-count');

            try {
                const response = await fetch(`/like/${postId}`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' }
                });

                if (response.ok) {
                    const data = await response.json();
                    
                    if (data.isLiked) {
                        heartIcon.classList.replace('far', 'fas');
                        showToast('Post Liked! ❤️', 'danger');
                    } else {
                        heartIcon.classList.replace('fas', 'far');
                        showToast('Post Unliked', 'dark');
                    }
                    
                    likesCountSpan.textContent = `${data.likesCount} Likes`;
                    
                    heartIcon.style.transform = 'scale(1.3)';
                    setTimeout(() => heartIcon.style.transform = 'scale(1)', 200);
                }
            } catch (err) {
                showToast('Error liking post', 'danger');
            }
        });
    });

    // --- Follow Functionality ---
    const followBtn = document.getElementById('btn-follow');
    if (followBtn) {
        followBtn.addEventListener('click', async function() {
            const userId = this.dataset.userId;
            const followersCountSpan = document.getElementById('followers-count');

            toggleLoading(this, true);

            try {
                const response = await fetch(`/profile/follow/${userId}`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' }
                });

                if (response.ok) {
                    const data = await response.json();
                    
                    if (data.isFollowing) {
                        this.textContent = 'Unfollow';
                        this.classList.replace('btn-primary', 'btn-outline-primary');
                        showToast('User Followed! 👤', 'primary');
                    } else {
                        this.textContent = 'Follow';
                        this.classList.replace('btn-outline-primary', 'btn-primary');
                        showToast('User Unfollowed', 'dark');
                    }
                    
                    if (followersCountSpan) followersCountSpan.textContent = data.followersCount;
                }
            } catch (err) {
                showToast('Error following user', 'danger');
            } finally {
                // Since toggleLoading changes innerHTML, we need to manually fix text if not careful
                // For the follow button, we just re-run the logic after setting original content back
                const isNowFollowing = this.textContent === 'Unfollow';
                toggleLoading(this, false);
                this.textContent = isNowFollowing ? 'Unfollow' : 'Follow';
            }
        });
    }

    // --- AJAX Comment Functionality ---
    const commentForms = document.querySelectorAll('.comment-form');
    commentForms.forEach(form => {
        form.addEventListener('submit', async function(e) {
            e.preventDefault();
            const postId = this.dataset.postId;
            const input = this.querySelector('input[name="text"]');
            const submitBtn = this.querySelector('button');
            const commentsList = document.querySelector(`#comments-list-${postId}`);
            const commentCount = document.querySelector(`#comment-count-${postId}`);

            if (!input.value.trim()) return;

            toggleLoading(submitBtn, true);

            try {
                const response = await fetch(`/comment/${postId}`, {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        'X-Requested-With': 'XMLHttpRequest'
                    },
                    body: JSON.stringify({ text: input.value })
                });

                if (response.ok) {
                    const data = await response.json();
                    
                    // Add comment to UI
                    if (commentsList) {
                        const commentHtml = `
                            <div class="comment-item animate-up">
                                <div class="d-flex">
                                    <div class="avatar-sm me-2">${data.username.charAt(0).toUpperCase()}</div>
                                    <div class="comment-body">
                                        <span class="fw-bold me-2">@${data.username}</span>
                                        <span class="text-break">${data.text}</span>
                                    </div>
                                </div>
                            </div>
                        `;
                        commentsList.insertAdjacentHTML('beforeend', commentHtml);
                    } else {
                        // If no list exists yet (first comment), refresh or create container
                        location.reload(); 
                    }

                    // Update count
                    if (commentCount) {
                        const currentCount = parseInt(commentCount.textContent) || 0;
                        commentCount.textContent = `${currentCount + 1} Comments`;
                    }

                    input.value = '';
                    showToast('Comment added! 💬', 'success');
                }
            } catch (err) {
                showToast('Error adding comment', 'danger');
            } finally {
                toggleLoading(submitBtn, false);
            }
        });
    });

    // --- Animations & UX ---
    const posts = document.querySelectorAll('.post-card');
    const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.classList.add('animate-up');
                entry.target.style.opacity = '1';
                observer.unobserve(entry.target);
            }
        });
    }, { threshold: 0.1 });

    posts.forEach(post => {
        post.style.opacity = '0';
        observer.observe(post);
    });
});
