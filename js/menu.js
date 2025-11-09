// Menü gomb funkcionalitás
document.addEventListener('DOMContentLoaded', () => {
    const menuToggle = document.getElementById('menu-toggle');
    const sidebar = document.querySelector('.sidebar');
    
    if (menuToggle && sidebar) {
        menuToggle.addEventListener('click', () => {
            sidebar.classList.toggle('show');
        });

        // Kattintás az oldalsávon kívülre, hogy bezárja a menüt
        document.addEventListener('click', (event) => {
            // Ellenőrizd, hogy a kattintás nem a menügombra vagy az oldalsávra történt-e
            if (!sidebar.contains(event.target) && !menuToggle.contains(event.target) && sidebar.classList.contains('show')) {
                sidebar.classList.remove('show');
            }
        });
    }
});