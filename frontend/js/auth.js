(() => {
  const tabLogin = document.getElementById('tabLogin');
  const tabRegister = document.getElementById('tabRegister');
  const loginForm = document.getElementById('loginForm');
  const registerForm = document.getElementById('registerForm');

  // If already logged in, go straight to the dashboard.
  if (API.getToken() && API.getUser()) {
    window.location.href = 'dashboard.html';
  }

  tabLogin.addEventListener('click', () => {
    tabLogin.classList.add('active');
    tabRegister.classList.remove('active');
    loginForm.style.display = 'block';
    registerForm.style.display = 'none';
  });

  tabRegister.addEventListener('click', () => {
    tabRegister.classList.add('active');
    tabLogin.classList.remove('active');
    registerForm.style.display = 'block';
    loginForm.style.display = 'none';
  });

  loginForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const errorBox = document.getElementById('loginError');
    errorBox.textContent = '';

    const email = document.getElementById('loginEmail').value.trim();
    const password = document.getElementById('loginPassword').value;
    const deviceLabel = document.getElementById('loginDevice').value.trim();

    try {
      const { data } = await API.login({ email, password, deviceLabel });
      API.setToken(data.token);
      API.setUser(data.user);
      window.location.href = 'dashboard.html';
    } catch (err) {
      errorBox.textContent = err.message;
    }
  });

  registerForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const errorBox = document.getElementById('registerError');
    errorBox.textContent = '';

    const payload = {
      name: document.getElementById('regName').value.trim(),
      email: document.getElementById('regEmail').value.trim(),
      rollNumber: document.getElementById('regRoll').value.trim(),
      role: document.getElementById('regRole').value,
      password: document.getElementById('regPassword').value
    };

    try {
      await API.register(payload);
      tabLogin.click();
      document.getElementById('loginEmail').value = payload.email;
      alert('Registration successful. Please log in.');
    } catch (err) {
      errorBox.textContent = err.message;
    }
  });
})();
