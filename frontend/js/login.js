let mode = 'login'; // or 'register'

const form = document.getElementById('login-form');
const nameField = document.getElementById('name-field');
const nameInput = document.getElementById('name');
const submitBtn = document.getElementById('submit-btn');
const formTitle = document.getElementById('form-title');
const formLede = document.getElementById('form-lede');
const switchText = document.getElementById('switch-text');
const switchBtn = document.getElementById('switch-btn');
const formMsg = document.getElementById('form-msg');

// If already logged in, skip straight to the dashboard
if (Auth.isLoggedIn()) {
  window.location.href = 'index.html';
}

switchBtn.addEventListener('click', () => {
  mode = mode === 'login' ? 'register' : 'login';
  const isRegister = mode === 'register';

  nameField.style.display = isRegister ? 'block' : 'none';
  nameInput.required = isRegister;
  formTitle.textContent = isRegister ? 'Create account' : 'Sign in';
  formLede.textContent = isRegister
    ? 'Set up access to the security console.'
    : 'Access your live security dashboard.';
  submitBtn.textContent = isRegister ? 'Create account' : 'Sign in';
  switchText.textContent = isRegister ? 'Already have an account?' : "Don't have an account?";
  switchBtn.textContent = isRegister ? 'Sign in' : 'Create one';
  formMsg.className = 'form-msg';
});

form.addEventListener('submit', async (e) => {
  e.preventDefault();
  formMsg.className = 'form-msg';
  submitBtn.disabled = true;

  const email = document.getElementById('email').value.trim();
  const password = document.getElementById('password').value;
  const name = nameInput.value.trim();

  try {
    const endpoint = mode === 'register' ? '/api/auth/register' : '/api/auth/login';
    const body = mode === 'register' ? { name, email, password } : { email, password };

    const data = await apiRequest(endpoint, { method: 'POST', body, auth: false });
    Auth.setSession(data.token, data.user);

    formMsg.textContent = 'Success — redirecting...';
    formMsg.className = 'form-msg ok';
    setTimeout(() => { window.location.href = 'index.html'; }, 400);
  } catch (err) {
    formMsg.textContent = err.message;
    formMsg.className = 'form-msg error';
    submitBtn.disabled = false;
  }
});
