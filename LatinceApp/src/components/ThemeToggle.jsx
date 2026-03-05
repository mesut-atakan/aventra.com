function ThemeToggle({ darkMode, onToggle }) {
  return (
    <button className="theme-toggle" onClick={onToggle} type="button">
      {darkMode ? '☀️ Aydınlık Mod' : '🌙 Karanlık Mod'}
    </button>
  );
}

export default ThemeToggle;
