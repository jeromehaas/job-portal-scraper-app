// FUNCTION: GET ELEMENT
const getElement = (id) => {

  // RETURN ELEMENT
  return document.getElementById(id);
};

// SETUP DOM ELEMENTS
const elements = {
  lastScraped: getElement('lastScraped'),
  refreshButton: getElement('refreshButton'),
  refreshIcon: getElement('refreshIcon'),
  refreshLabel: getElement('refreshLabel'),
  totalCount: getElement('totalCount'),
  sourcesCount: getElement('sourcesCount'),
  filteredCount: getElement('filteredCount'),
  searchInput: getElement('searchInput'),
  clearTagButton: getElement('clearTagButton'),
  resultInfo: getElement('resultInfo'),
  tableWrap: getElement('tableWrap'),
  toast: getElement('toast'),
};

// FUNCTION: GET SOURCE BUTTONS
const getSourceButtons = () => {

  // RETURN BUTTONS
  return document.querySelectorAll('[data-source]');
};

// EXPORTS
export {
  elements,
  getSourceButtons,
};
