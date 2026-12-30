// Every course category has its own colours and doodle character.
export const CATEGORIES = {
  'Web Development': { from: '#4f35e0', to: '#c026d3', doodle: 'lappy' },
  'Data Science': { from: '#0891b2', to: '#4f35e0', doodle: 'chart' },
  'AI and ML': { from: '#9333ea', to: '#e83e9c', doodle: 'robot' },
  Cloud: { from: '#0284c7', to: '#16bfe8', doodle: 'cloud' },
  Cybersecurity: { from: '#0b8a4b', to: '#0891b2', doodle: 'shield' },
  Design: { from: '#e83e9c', to: '#ff8a2a', doodle: 'paint' },
  Programming: { from: '#4338ca', to: '#0891b2', doodle: 'pencil' },
  Business: { from: '#d9480f', to: '#e83e9c', doodle: 'bag' },
};
export const LEVELS = ['Beginner', 'Intermediate', 'Advanced'];
export const styleOf = (category) => CATEGORIES[category] || CATEGORIES['Web Development'];
