document.addEventListener('DOMContentLoaded', () => {
    const searchInput = document.getElementById('module-search');
    const filterButtons = document.querySelectorAll('.filter-button');
    const categories = document.querySelectorAll('.category-block');
    const resultCount = document.getElementById('results-count');
    const noResults = document.getElementById('no-results');
    const resetButton = document.getElementById('reset-module-filters');

    if (!searchInput || !resultCount || !noResults || !resetButton || categories.length === 0) return;

    let activeCategory = 'all';
    const cards = [...document.querySelectorAll('.action-card')];

    const normalize = (value) => value
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLocaleLowerCase('es');

    const updateModules = () => {
        const query = normalize(searchInput.value.trim());
        let visibleCount = 0;

        categories.forEach((category) => {
            const categoryMatches = activeCategory === 'all' || category.dataset.category === activeCategory;
            let visibleInCategory = 0;

            category.querySelectorAll('.action-card').forEach((card) => {
                const searchableText = normalize(card.textContent || '');
                const matches = categoryMatches && searchableText.includes(query);
                card.hidden = !matches;
                if (matches) visibleInCategory += 1;
            });

            category.hidden = visibleInCategory === 0;
            visibleCount += visibleInCategory;
        });

        resultCount.textContent = `Se muestran ${visibleCount} de ${cards.length} módulos`;
        noResults.hidden = visibleCount > 0;
    };

    searchInput.addEventListener('input', updateModules);

    resetButton.addEventListener('click', () => {
        searchInput.value = '';
        activeCategory = 'all';
        filterButtons.forEach((button) => {
            button.setAttribute('aria-pressed', String(button.dataset.filter === 'all'));
        });
        updateModules();
        searchInput.focus();
    });

    filterButtons.forEach((button) => {
        button.addEventListener('click', () => {
            activeCategory = button.dataset.filter || 'all';
            filterButtons.forEach((filterButton) => {
                filterButton.setAttribute('aria-pressed', String(filterButton === button));
            });
            updateModules();
        });
    });

    updateModules();
});
