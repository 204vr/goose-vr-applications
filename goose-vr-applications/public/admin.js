const loginCard = document.getElementById("login-card");
const dashboard = document.getElementById("dashboard");
const list = document.getElementById("applications");
const loginMessage = document.getElementById("login-message");
let adminPassword = "";
document.getElementById("login").addEventListener("click", async () => {
  adminPassword = document.getElementById("password").value;
  await loadApplications(true);
});
document.getElementById("refresh").addEventListener("click", () => loadApplications(false));
async function loadApplications(firstLogin) {
  loginMessage.textContent = "";
  try {
    const response = await fetch("/api/admin/applications", { headers: { "x-admin-password": adminPassword } });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || "Could not log in.");
    loginCard.hidden = true;
    dashboard.hidden = false;
    list.innerHTML = "";
    if (!data.length) { list.innerHTML = '<div class="empty">No applications yet.</div>'; return; }
    data.forEach(item => {
      const card = document.createElement("article");
      card.className = "application-item";
      const heading = document.createElement("div");
      heading.className = "application-item-head";
      const name = document.createElement("h3");
      name.textContent = item.username + " — " + item.type;
      const status = document.createElement("span");
      status.className = "status " + item.status.toLowerCase();
      status.textContent = item.status;
      heading.append(name, status);
      const details = document.createElement("p");
      details.textContent = "Age: " + item.age + " · Contact: " + item.contact;
      const why = document.createElement("p");
      why.textContent = item.experience;
      const answers = document.createElement("p");
      answers.textContent = item.answers;
      const links = document.createElement("p");
      links.textContent = item.links ? "Links: " + item.links : "No links provided";
      const date = document.createElement("small");
      date.textContent = new Date(item.created_at).toLocaleString();
      const actions = document.createElement("div");
      actions.className = "actions";
      ["Pending", "Approved", "Rejected"].forEach(value => {
        const button = document.createElement("button");
        button.className = "refresh";
        button.textContent = value;
        button.addEventListener("click", () => updateStatus(item.id, value));
        actions.append(button);
      });
      card.append(heading, details, why, answers, links, date, actions);
      list.append(card);
    });
  } catch (error) {
    if (firstLogin) loginMessage.textContent = error.message;
    else list.innerHTML = '<div class="empty">' + error.message + '</div>';
  }
}
async function updateStatus(id, status) {
  const response = await fetch("/api/admin/applications/" + id, {
    method: "PATCH",
    headers: { "Content-Type": "application/json", "x-admin-password": adminPassword },
    body: JSON.stringify({ status })
  });
  if (response.ok) loadApplications(false);
  else alert("Could not update status.");
}