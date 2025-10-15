class LinkHub {
    constructor() {
        this.links = [];
        this.filteredLinks = [];
        this.categories = new Set();
        this.currentCategory = 'all';
        this.searchTerm = '';
        this.sortBy = 'popularity';
        this.pendingLinks = JSON.parse(localStorage.getItem('pendingLinks') || '[]');
        
        this.initializeApp();
    }

    async initializeApp() {
        await this.loadLinks();
        this.initializeEventListeners();
        this.renderCategories();
        this.renderLinks();
        this.initializeForm();
    }

    async loadLinks() {
        try {
            // Try to load from local JSON file first
            const response = await fetch('./links.json');
            if (response.ok) {
                this.links = await response.json();
            } else {
                // Fallback to sample data if file doesn't exist
                this.links = this.getSampleData();
            }
        } catch (error) {
            console.warn('Could not load links.json, using sample data:', error);
            this.links = this.getSampleData();
        }
        
        // Add pending links from localStorage
        this.links = [...this.links, ...this.pendingLinks];
        this.extractCategories();
    }

    getSampleData() {
        return [
            {
                "id": 1,
                "title": "MDN Web Docs",
                "url": "https://developer.mozilla.org",
                "category": "documentation",
                "description": "Comprehensive documentation for web technologies",
                "tags": ["html", "css", "javascript", "docs"],
                "popularity": 95
            },
            {
                "id": 2,
                "title": "CSS Tricks",
                "url": "https://css-tricks.com",
                "category": "tutorials",
                "description": "Tips, tricks, and techniques for CSS",
                "tags": ["css", "design", "frontend"],
                "popularity": 88
            },
            {
                "id": 3,
                "title": "JavaScript Info",
                "url": "https://javascript.info",
                "category": "tutorials",
                "description": "Modern JavaScript tutorial from the basics to advanced topics",
                "tags": ["javascript", "tutorial", "es6"],
                "popularity": 92
            },
            {
                "id": 4,
                "title": "React Documentation",
                "url": "https://reactjs.org",
                "category": "frameworks",
                "description": "Official React documentation and tutorial",
                "tags": ["react", "javascript", "frontend"],
                "popularity": 90
            },
            {
                "id": 5,
                "title": "Vue.js Guide",
                "url": "https://vuejs.org",
                "category": "frameworks",
                "description": "Progressive JavaScript framework for building user interfaces",
                "tags": ["vue", "javascript", "frontend"],
                "popularity": 85
            },
            {
                "id": 6,
                "title": "Web.dev",
                "url": "https://web.dev",
                "category": "learning",
                "description": "Google's resource for modern web development",
                "tags": ["pwa", "performance", "best-practices"],
                "popularity": 82
            }
        ];
    }

    extractCategories() {
        this.categories.clear();
        this.links.forEach(link => {
            this.categories.add(link.category);
        });
    }

    initializeEventListeners() {
        // Search with debouncing
        const searchInput = document.getElementById('searchInput');
        searchInput.addEventListener('input', this.debounce(() => {
            this.searchTerm = searchInput.value.toLowerCase();
            this.filterAndRenderLinks();
        }, 300));

        // Sort
        const sortSelect = document.getElementById('sortSelect');
        sortSelect.addEventListener('change', (e) => {
            this.sortBy = e.target.value;
            this.filterAndRenderLinks();
        });

        // Theme toggle
        const themeToggle = document.getElementById('themeToggle');
        themeToggle.addEventListener('click', () => {
            this.toggleTheme();
        });

        // Export button
        const exportBtn = document.getElementById('exportBtn');
        exportBtn.addEventListener('click', () => {
            this.exportLinks();
        });

        // Modal controls
        const addLinkBtn = document.getElementById('addLinkBtn');
        const closeModal = document.getElementById('closeModal');
        const cancelBtn = document.getElementById('cancelBtn');
        const modal = document.getElementById('addLinkModal');

        addLinkBtn.addEventListener('click', () => this.openModal());
        closeModal.addEventListener('click', () => this.closeModal());
        cancelBtn.addEventListener('click', () => this.closeModal());
        
        modal.addEventListener('click', (e) => {
            if (e.target === modal) this.closeModal();
        });

        // Form submission
        const form = document.getElementById('linkForm');
        form.addEventListener('submit', (e) => this.handleFormSubmit(e));

        // Form input listeners for real-time validation and preview
        const formInputs = ['linkTitle', 'linkUrl', 'linkCategory', 'linkDescription', 'linkTags'];
        formInputs.forEach(inputId => {
            document.getElementById(inputId).addEventListener('input', () => this.updatePreview());
        });

        // Keyboard navigation
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape') this.closeModal();
        });
    }

    initializeForm() {
        const categorySelect = document.getElementById('linkCategory');
        categorySelect.innerHTML = '<option value="">Select a category</option>';
        
        this.categories.forEach(category => {
            const option = document.createElement('option');
            option.value = category;
            option.textContent = this.capitalizeFirstLetter(category);
            categorySelect.appendChild(option);
        });
    }

    renderCategories() {
        const categoryList = document.getElementById('categoryList');
        
        // Clear existing categories except "All"
        const allCategory = categoryList.querySelector('[data-category="all"]');
        categoryList.innerHTML = '';
        categoryList.appendChild(allCategory);

        // Add categories
        this.categories.forEach(category => {
            const li = document.createElement('li');
            li.className = 'category-item';
            li.textContent = this.capitalizeFirstLetter(category);
            li.setAttribute('data-category', category);
            li.setAttribute('role', 'option');
            li.setAttribute('tabindex', '0');
            
            li.addEventListener('click', () => this.handleCategoryClick(category));
            li.addEventListener('keydown', (e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    this.handleCategoryClick(category);
                }
            });
            
            categoryList.appendChild(li);
        });
    }

    handleCategoryClick(category) {
        this.currentCategory = category;
        
        // Update active state
        document.querySelectorAll('.category-item').forEach(item => {
            item.classList.remove('active');
            item.setAttribute('aria-selected', 'false');
        });
        
        const activeItem = document.querySelector(`[data-category="${category}"]`);
        if (activeItem) {
            activeItem.classList.add('active');
            activeItem.setAttribute('aria-selected', 'true');
        }
        
        this.filterAndRenderLinks();
    }

    filterAndRenderLinks() {
        this.filteredLinks = this.links.filter(link => {
            const matchesCategory = this.currentCategory === 'all' || link.category === this.currentCategory;
            const matchesSearch = !this.searchTerm || 
                link.title.toLowerCase().includes(this.searchTerm) ||
                link.description.toLowerCase().includes(this.searchTerm) ||
                link.tags.some(tag => tag.toLowerCase().includes(this.searchTerm));
            
            return matchesCategory && matchesSearch;
        });

        this.sortLinks();
        this.renderLinks();
    }

    sortLinks() {
        this.filteredLinks.sort((a, b) => {
            if (this.sortBy === 'popularity') {
                return b.popularity - a.popularity;
            } else {
                return a.title.localeCompare(b.title);
            }
        });
    }

    renderLinks() {
        const linksGrid = document.getElementById('linksGrid');
        
        if (this.filteredLinks.length === 0) {
            linksGrid.innerHTML = `
                <div class="no-results">
                    <h3>No links found</h3>
                    <p>Try adjusting your search or category filter</p>
                </div>
            `;
            return;
        }

        linksGrid.innerHTML = this.filteredLinks.map(link => `
            <a href="${link.url}" target="_blank" rel="noopener noreferrer" class="link-card" aria-label="${link.title}">
                <div class="link-header">
                    <h3 class="link-title">${link.title}</h3>
                    <span class="link-category">${this.capitalizeFirstLetter(link.category)}</span>
                </div>
                <p class="link-description">${link.description}</p>
                <div class="link-tags">
                    ${link.tags.map(tag => `<span class="tag">#${tag}</span>`).join('')}
                </div>
                <div class="link-stats">
                    <span>Popularity: ${link.popularity}</span>
                </div>
            </a>
        `).join('');
    }

    openModal() {
        const modal = document.getElementById('addLinkModal');
        modal.classList.add('active');
        modal.setAttribute('aria-hidden', 'false');
        document.getElementById('linkTitle').focus();
    }

    closeModal() {
        const modal = document.getElementById('addLinkModal');
        modal.classList.remove('active');
        modal.setAttribute('aria-hidden', 'true');
        this.resetForm();
    }

    resetForm() {
        document.getElementById('linkForm').reset();
        this.clearErrors();
        this.updatePreview();
    }

    clearErrors() {
        document.querySelectorAll('.form-error').forEach(error => {
            error.classList.remove('active');
        });
    }

    updatePreview() {
        const title = document.getElementById('linkTitle').value || 'Your link title will appear here';
        const category = document.getElementById('linkCategory').value || 'category';
        const description = document.getElementById('linkDescription').value || 'Description will appear here';
        const tags = document.getElementById('linkTags').value.split(',').map(tag => tag.trim()).filter(tag => tag);

        const preview = document.getElementById('linkPreview');
        preview.querySelector('.link-title').textContent = title;
        preview.querySelector('.link-category').textContent = this.capitalizeFirstLetter(category);
        preview.querySelector('.link-description').textContent = description;
        
        const tagsContainer = preview.querySelector('.link-tags');
        tagsContainer.innerHTML = tags.map(tag => `<span class="tag">#${tag}</span>`).join('');
    }

    handleFormSubmit(e) {
        e.preventDefault();
        
        if (this.validateForm()) {
            this.submitLink();
        }
    }

    validateForm() {
        let isValid = true;
        this.clearErrors();

        const title = document.getElementById('linkTitle').value.trim();
        const url = document.getElementById('linkUrl').value.trim();
        const category = document.getElementById('linkCategory').value;

        if (!title) {
            document.getElementById('titleError').classList.add('active');
            isValid = false;
        }

        if (!url || !this.isValidUrl(url)) {
            document.getElementById('urlError').classList.add('active');
            isValid = false;
        }

        if (!category) {
            document.getElementById('categoryError').classList.add('active');
            isValid = false;
        }

        return isValid;
    }

    isValidUrl(string) {
        try {
            new URL(string);
            return true;
        } catch (_) {
            return false;
        }
    }

    submitLink() {
        const newLink = {
            id: Date.now(), // Simple ID generation
            title: document.getElementById('linkTitle').value.trim(),
            url: document.getElementById('linkUrl').value.trim(),
            category: document.getElementById('linkCategory').value,
            description: document.getElementById('linkDescription').value.trim(),
            tags: document.getElementById('linkTags').value.split(',').map(tag => tag.trim()).filter(tag => tag),
            popularity: 0 // New links start with 0 popularity
        };

        // Add to pending links in localStorage
        this.pendingLinks.push(newLink);
        localStorage.setItem('pendingLinks', JSON.stringify(this.pendingLinks));

        // Show success message
        this.showSuccessMessage();

        // Close modal and reset form
        setTimeout(() => {
            this.closeModal();
            // Optional: Refresh the links to show the new one
            // this.links.push(newLink);
            // this.extractCategories();
            // this.renderCategories();
            // this.filterAndRenderLinks();
        }, 1500);
    }

    showSuccessMessage() {
        const form = document.getElementById('linkForm');
        const successMsg = document.createElement('div');
        successMsg.className = 'success-message active';
        successMsg.textContent = 'Link submitted successfully! It will be reviewed before appearing publicly.';
        
        form.insertBefore(successMsg, form.firstChild);
    }

    toggleTheme() {
        const currentTheme = document.documentElement.getAttribute('data-theme');
        const newTheme = currentTheme === 'dark' ? 'light' : 'dark';
        
        document.documentElement.setAttribute('data-theme', newTheme);
        localStorage.setItem('theme', newTheme);
        
        const themeToggle = document.getElementById('themeToggle');
        themeToggle.textContent = newTheme === 'dark' ? '☀️' : '🌙';
    }

    exportLinks() {
        const dataStr = JSON.stringify(this.links, null, 2);
        const dataBlob = new Blob([dataStr], { type: 'application/json' });
        
        const url = URL.createObjectURL(dataBlob);
        const link = document.createElement('a');
        link.href = url;
        link.download = 'community-links.json';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
    }

    // Utility function to debounce input
    debounce(func, wait) {
        let timeout;
        return function executedFunction(...args) {
            const later = () => {
                clearTimeout(timeout);
                func(...args);
            };
            clearTimeout(timeout);
            timeout = setTimeout(later, wait);
        };
    }

    capitalizeFirstLetter(string) {
        return string.charAt(0).toUpperCase() + string.slice(1);
    }

    // Public method to export current links
    exportLinks() {
        return JSON.stringify(this.links, null, 2);
    }
}

// Initialize the application when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    window.linkHub = new LinkHub();
    
    // Load saved theme
    const savedTheme = localStorage.getItem('theme') || 'light';
    document.documentElement.setAttribute('data-theme', savedTheme);
    
    const themeToggle = document.getElementById('themeToggle');
    themeToggle.textContent = savedTheme === 'dark' ? '☀️' : '🌙';
});