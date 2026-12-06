async function loadApp() {
  const sections = ["intro.html", "home.html", "timeline.html", "navigation.html", "card-details/thesis.html", "card-details/masters.html", "card-details/roles.html", "card-details/medical-research.html", "card-details/sony.html", "card-details/verloop.html", "card-details/tiger-analytics.html", "card-details/bachelors.html"];
  try {
    const responses = await Promise.all(sections.map((section) => fetch(section, { cache: "no-cache" })));
    if (responses.some((response) => !response.ok)) {
      throw new Error("Could not load the portfolio sections.");
    }

    const markup = await Promise.all(responses.map((response) => response.text()));
    document.querySelector("#app").innerHTML = markup.join("");

    const script = document.createElement("script");
    script.src = "intro.js?v=33";
    script.onload = () => {
      if (location.hash) {
        document.getElementById(location.hash.slice(1))?.scrollIntoView();
      }
    };
    document.body.append(script);
  } catch (error) {
    document.querySelector("#app").textContent = "Could not load the portfolio. Please refresh the page.";
    console.error(error);
  }
}

loadApp();
