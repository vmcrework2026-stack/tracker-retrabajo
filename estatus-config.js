// Conexión del tracker por estatus a Supabase.
// Pega aquí la "Project URL" y la llave "publishable" (anon public) de Supabase > Project Settings > API.
// Esa llave es pública por diseño: lo que cada usuario puede ver lo controlan el login y las reglas RLS.
// NUNCA pongas aquí la llave secret / service_role.
// Si se dejan vacías, la página abre en modo demostración con datos ficticios.
window.RW_SUPABASE = {
  url: "",
  key: ""
};
