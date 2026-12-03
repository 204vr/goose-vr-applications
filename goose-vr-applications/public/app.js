const choices = document.querySelectorAll(".choice");
const typeInput = document.getElementById("type");
const title = document.getElementById("form-title");
const extraLabel = document.getElementById("extra-label");
const extraTextarea = extraLabel.querySelector("textarea");
choices.forEach(button => button.addEventListener("click", () => {
  choices.forEach(item => item.classList.toggle("active", item === button));
  const type = button.dataset.type;
  typeInput.value = type;
  title.textContent = type === "Staff" ? "Staff application" : "Content creator application";
  extraLabel.firstChild.textContent = type === "Staff" ? "Why would you make a good staff member? *" : "What content would you create for Goose VR? *";
  extraTextarea.placeholder = type === "Staff" ? "Give an example of how you would help the community..." : "Tell us about your content ideas, platforms and style...";
}));
document.getElementById("application-form").addEventListener("submit", async event => {
  event.preventDefault();
  const form = event.currentTarget;
  const button = form.querySelector(".submit");
  const message = document.getElementById("message");
  const data = Object.fromEntries(new FormData(form).entries());
  data.type = typeInput.value;
  button.disabled = true;
  button.textContent = "SUBMITTING...";
  message.textContent = "";
  try {
    const response = await fetch("/api/applications", {
      method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(data)
    });
    const result = await response.json();
    if (!response.ok) throw new Error(result.error || "Submission failed.");
    form.reset();
    message.textContent = "Application received! Your reference number is #" + result.id + ".";
    message.className = "message success";
  } catch (error) {
    message.textContent = error.message;
    message.className = "message error";
  } finally {
    button.disabled = false;
    button.innerHTML = 'SUBMIT APPLICATION <span>↗</span>';
  }
});