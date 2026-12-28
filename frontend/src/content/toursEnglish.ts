// OS PASSEIOS EM INGLÊS. O que não é texto (coordenadas, fotos, minutos) vem de tours.ts
type EnglishTour = {
  name: string;
  summary: string;
  area: string;
  duration: string;
  placeName: string;
  photoAlt: string;
  tagline: string;
  idealFor: string;
  level: string;
  about: string[];
  schedule: { title: string; text: string }[];
  bring: string;
  meeting: { place: string; text: string };
};

const END = { title: "End of the tour", text: "We walk back to the meeting point together." };

export const ENGLISH_TOURS: Record<string, EnglishTour> = {
  observacao: {
    name: "Guided stargazing in the cerrado",
    summary:
      "Constellations, planets and the Milky Way, with the naked eye and through the telescope, led by an astronomy guide.",
    area: "Alto Paraíso de Goiás",
    duration: "2h 30min",
    placeName: "Alto Paraíso de Goiás",
    photoAlt: "The Milky Way crossing the sky above a hill in Chapada dos Veadeiros",
    tagline: "Learn to find your way around the sky, with a guide and a telescope.",
    idealFor: "First-time stargazers",
    level: "Beginner",
    about: [
      "You arrive knowing nothing and leave pointing out constellations. We start with the naked eye, so your eyes get used to the dark, and then move on to the telescope.",
      "Every night is different: some belong to a planet, some to the Moon and some to the whole Milky Way. The guide shapes the talk around what the sky shows.",
    ],
    schedule: [
      {
        title: "Meeting and introductions",
        text: "The group gets to know each other over hot tea.",
      },
      {
        title: "The sky with the naked eye",
        text: "Constellations, planets and the Milky Way, when the Moon allows it.",
      },
      { title: "Telescope time", text: "Everyone takes an unhurried look, one at a time." },
      {
        title: "Stories and photos",
        text: "Questions, curiosities and a group photo under the stars.",
      },
      END,
    ],
    bring: "A coat, a flashlight with red light and insect repellent.",
    meeting: { place: "Downtown Alto Paraíso de Goiás", text: "Please arrive 10 minutes early." },
  },
  astrofoto: {
    name: "Milky Way astrophotography",
    summary: "Learn to photograph the sky with a tripod and a camera. Small group, long exposures.",
    area: "National Park",
    duration: "4h",
    placeName: "Chapada dos Veadeiros National Park",
    photoAlt: "The Milky Way and many stars behind a tree in Chapada dos Veadeiros National Park",
    tagline: "Go home with your own photo of the Milky Way.",
    idealFor: "People who already use a camera in manual mode",
    level: "Intermediate",
    about: [
      "A group of six people at most, far from the city lights. The guide helps each one with focus, exposure time and framing.",
      "There is time to get it wrong, adjust and try again. At the end, we show you how to edit the image on your phone or computer.",
    ],
    schedule: [
      {
        title: "Meeting and setup",
        text: "We check camera, lens and tripod before it gets fully dark.",
      },
      { title: "First photos", text: "Focusing on the stars and exposure time, step by step." },
      {
        title: "Milky Way and landscape",
        text: "Composition with trees, rocks and silhouettes.",
      },
      { title: "Warm break", text: "Coffee, tea and a look at the group's photos." },
      { title: "Painting with light", text: "Flashlights to light the scene during the shot." },
      END,
    ],
    bring: "A camera with manual mode, a tripod and a coat.",
    meeting: {
      place: "National Park entrance, in São Jorge",
      text: "Please arrive 15 minutes early.",
    },
  },
  familia: {
    name: "Family constellation night",
    summary: "Stories of the indigenous sky and mythology, made for children aged 6 and up.",
    area: "São Jorge village",
    duration: "2h",
    placeName: "São Jorge village",
    photoAlt: "The Milky Way above the trees in São Jorge village",
    tagline: "Stories about the sky for children and adults to hear together.",
    idealFor: "Families with children aged 6 and up",
    level: "All ages",
    about: [
      "Lying on a beach blanket, we join the dots and tell the stories: Greek mythology and also what indigenous peoples see in the same sky.",
      "It is shorter and starts earlier, at the children's pace. They can ask anything, and they really do.",
    ],
    schedule: [
      { title: "Meeting in the village", text: "Each child picks a star of the night." },
      {
        title: "Stories of the sky",
        text: "Constellations told in a circle, with everyone joining in.",
      },
      {
        title: "The Moon and the planets",
        text: "A look through the telescope, with a step stool for the little ones.",
      },
      { title: "Snack and questions", text: "Hot tea and the famous round of whys." },
      END,
    ],
    bring: "A coat and a blanket to lie on.",
    meeting: { place: "São Jorge village square", text: "Please arrive 10 minutes early." },
  },
};
