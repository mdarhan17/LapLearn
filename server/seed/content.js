// Course content for the demo data.
// Lap = [lap title, [lesson title, minutes, lesson notes], ...]
export const courseContent = [
  {
    title: 'Full Stack Web Development with MERN',
    category: 'Web Development', level: 'Intermediate', duration: '16 weeks', fee: 18000, trainer: 0,
    description: 'Build complete web applications with MongoDB, Express, React and Node.js. You start with plain HTML and finish with a deployed project that you can show in an interview.',
    syllabus: ['Build responsive pages with HTML and CSS', 'Write modern JavaScript', 'Create React apps with hooks and routing', 'Design REST APIs with Express', 'Store data in MongoDB with Mongoose', 'Deploy a full project'],
    laps: [
      ['How the web works', ['Browser, server and HTTP', 25, 'A browser sends a request and a server sends back a response. HTTP is the set of rules both sides follow.\n\nEvery request has a method. GET reads data, POST creates data, PUT changes data and DELETE removes data.\n\nEvery response has a status code. 200 means success, 404 means not found and 500 means the server had an error.\n\nTry it: open the Network tab in your browser tools, refresh any page and look at the requests.'], ['Your developer setup', 20, 'You need three tools: VS Code to write code, Node.js to run JavaScript outside the browser, and Git to save versions of your work.\n\nAfter installing, open a terminal and run node -v and git --version. If you see version numbers, your setup is ready.']],
      ['HTML and CSS', ['Semantic HTML', 30, 'HTML gives a page its structure. Semantic tags such as header, nav, main, article and footer tell the browser and screen readers what each part means.\n\nUse one h1 for the page title, then h2 and h3 in order. Always connect a label to its input so that forms are easy to use.'], ['Flexbox and Grid', 40, 'Flexbox arranges items in one direction, a row or a column. Use justify-content for the main direction and align-items for the other direction.\n\nGrid arranges items in rows and columns together. grid-template-columns: repeat(3, 1fr) creates three equal columns.\n\nRule of thumb: Flexbox for a menu bar, Grid for a page of cards.']],
      ['Modern JavaScript', ['Variables, functions and arrays', 35, 'Use const for values that do not change and let for values that do. Avoid var, because it ignores block scope.\n\nArrow functions are a short way to write functions: const add = (a, b) => a + b.\n\nThree array methods solve most problems. map changes every item, filter keeps some items and reduce joins all items into one value.'], ['Promises and async await', 40, 'Some work takes time, such as loading data from a server. A promise represents a value that will arrive later.\n\nThe await keyword waits for a promise inside an async function. Wrap the code in try and catch so that errors are handled.\n\nExample: const response = await fetch(url); const data = await response.json();']],
      ['React basics', ['Components and props', 40, 'A React component is a function that returns JSX. JSX looks like HTML but it is JavaScript, so you write className instead of class.\n\nProps pass data from a parent to a child. A child must never change its props. Think of props as the settings of a component.'], ['State with useState', 35, 'State is data that can change while the app runs. const [count, setCount] = useState(0) creates a state value and a function to change it.\n\nWhen state changes, React draws the component again. Never change state directly. Always use the set function and create a new object or array.']],
      ['React in real apps', ['Effects and data loading', 40, 'useEffect runs code after React draws the screen. Use it to load data or to connect to something outside React.\n\nThe dependency array decides when it runs again. An empty array means only once after the first draw. Always show a loading state and an error state.'], ['Routing and forms', 35, 'React Router shows a different component for each address without loading a new page. Use Link instead of an a tag.\n\nIn a controlled form, each input value lives in state. This makes validation easy, because you always know the current value.']],
      ['Node and Express', ['Your first API', 45, 'Express is a small library for building servers with Node.js. A route connects a method and an address to a function.\n\nExample: app.get("/api/courses", (req, res) => res.json(courses)).\n\nreq holds what the browser sent and res sends the answer back.'], ['Middleware and errors', 35, 'Middleware is a function that runs between the request and the final route. Use it for login checks, validation and logging.\n\nCall next() to continue. An error handler has four parameters and must be the last middleware in the app.']],
      ['MongoDB and Mongoose', ['Documents and collections', 35, 'MongoDB saves data as documents, which look like JSON objects. A group of documents is a collection.\n\nMongoose adds a schema, so every document follows the same rules. Use required, enum and unique to protect your data.'], ['Relations and indexes', 40, 'Use an ObjectId with ref to connect documents, then populate to load the connected data.\n\nAn index makes searching fast, like the index of a book. Add one to every field that you search or sort often.']],
      ['Login and deployment', ['Passwords and JWT', 45, 'Never save a real password. Save a hash made with bcrypt, which cannot be turned back into the password.\n\nAfter login the server creates a JSON Web Token. The browser sends the token with each request to show who the user is. Keep the secret key only in the .env file.'], ['Going live', 40, 'Put the code on GitHub, the database on MongoDB Atlas and the app on a hosting service.\n\nBefore going live, check three things: secrets are in environment variables, the .env file is not on GitHub, and the app works on a phone.']],
    ],
    quizzes: [
      { title: 'React basics check', timeLimitMin: 8, questions: [
        ['What does useState return?', ['Only the current value', 'A value and a function to change it', 'A promise', 'A DOM element'], 1, 'useState returns an array with the value and its set function.'],
        ['How does a parent give data to a child component?', ['With props', 'With a cookie', 'With CSS', 'With an HTTP request'], 0, 'Props are the settings a parent passes to a child.'],
        ['When does useEffect with an empty dependency array run?', ['Before every render', 'After the first render only', 'Never', 'On every click'], 1, 'An empty array means there is nothing to watch, so it runs once.'],
        ['Which attribute is used for a CSS class in JSX?', ['class', 'cssClass', 'className', 'style'], 2, 'class is a reserved word in JavaScript, so React uses className.'],
      ] },
      { title: 'HTTP and Express', timeLimitMin: 6, questions: [
        ['Which status code means "not found"?', ['200', '301', '404', '500'], 2, '404 tells the browser that the address does not exist.'],
        ['Which method is normally used to create data?', ['GET', 'POST', 'DELETE', 'HEAD'], 1, 'POST sends new data to the server.'],
        ['What does next() do in middleware?', ['Stops the server', 'Continues to the next function', 'Sends JSON', 'Reloads the page'], 1, 'Without next() the request would wait forever.'],
      ] },
    ],
    assignments: [
      ['Responsive profile page', 'Create a one-page profile site with HTML and CSS. It must work on a phone and on a laptop. Submit your GitHub link.', 50, 20],
      ['React task list', 'Build a task list in React. Users can add, complete and delete tasks. Keep the tasks after a page refresh. Submit the GitHub link and a short note about what was difficult.', 100, 40],
      ['Express REST API', 'Create an API with four routes for a book collection. Use correct status codes and one error handler.', 100, 40],
    ],
  },
  {
    title: 'Python for Data Science', category: 'Data Science', level: 'Beginner', duration: '10 weeks', fee: 12000, trainer: 1,
    description: 'Go from your first Python line to cleaning, analysing and charting real data with pandas. No earlier coding knowledge is needed.',
    syllabus: ['Write clear Python programs', 'Clean messy data with pandas', 'Create charts that tell a story', 'Finish a full data analysis project'],
    laps: [
      ['Python foundations', ['Values, variables and types', 25, 'Python has a few basic types: int for whole numbers, float for decimals, str for text and bool for True or False.\n\nYou do not write the type. Python finds it from the value. Use type(x) to check.'], ['Lists and dictionaries', 35, 'A list keeps items in order: marks = [72, 88, 91]. A dictionary keeps pairs of key and value: student = {"name": "Asha", "marks": 88}.\n\nUse a list when order matters. Use a dictionary when you look things up by name.']],
      ['Working with pandas', ['DataFrames', 40, 'A DataFrame is a table with rows and columns. Load one with pd.read_csv("sales.csv").\n\nStart every analysis with head(), info() and describe(). They show the first rows, the column types and a quick summary.'], ['Cleaning data', 45, 'Real data has gaps and mistakes. isna().sum() counts empty cells in each column.\n\nYou can drop empty rows with dropna() or fill them with fillna(). Decide based on the meaning of the data, and write down what you did.']],
      ['Analysis and charts', ['Group and summarise', 40, 'groupby splits the table into groups, calculates a value for each group and joins the results.\n\nExample: sales.groupby("city")["amount"].sum() gives the total sales of each city.'], ['Choosing the right chart', 30, 'Use a bar chart to compare groups, a line chart to show change over time and a scatter plot to see the relation between two numbers.\n\nGive every chart a clear title and labels. Remove everything that does not help the reader.']],
      ['Mini project', ['Plan your analysis', 25, 'Begin with a question, not with a chart. Write one question that your data can answer.\n\nThen list the columns you need, clean them and only after that create charts.'], ['Present your results', 30, 'Put the answer first, then the evidence. Show at most three charts and explain each one in a single sentence.']],
    ],
    quizzes: [{ title: 'pandas quick quiz', timeLimitMin: 6, questions: [
      ['Which function shows the first rows of a DataFrame?', ['first()', 'head()', 'top()', 'start()'], 1, 'head() shows the first five rows by default.'],
      ['What does isna().sum() count?', ['All rows', 'Empty cells in each column', 'Duplicate rows', 'Text columns'], 1, 'isna() marks empty cells and sum() counts them.'],
      ['Which chart is best for change over time?', ['Pie chart', 'Line chart', 'Scatter plot', 'Table'], 1, 'A line shows direction and speed of change clearly.'],
    ] }],
    assignments: [['Clean the student survey', 'Load the survey data, fix the empty cells and explain each decision in one line. Submit the notebook as a ZIP or a link.', 50, 20]],
  },
  {
    title: 'Machine Learning Foundations', category: 'AI and ML', level: 'Intermediate', duration: '12 weeks', fee: 20000, trainer: 1,
    description: 'Understand how machines learn from data. Train, test and compare models with scikit-learn, and learn to explain the results in plain words.',
    syllabus: ['Prepare data for a model', 'Train regression and classification models', 'Measure results the right way', 'Avoid overfitting'],
    laps: [
      ['Thinking in models', ['What is machine learning', 25, 'In normal programming you write the rules. In machine learning the computer finds the rules from examples.\n\nSupervised learning uses examples with answers. Unsupervised learning finds groups without answers.'], ['Train and test data', 30, 'Never test a model with the same data it learned from. Split the data first, for example 80% for training and 20% for testing.\n\nA model that is great on training data and poor on test data is overfitting. It remembered the examples and did not learn the pattern.']],
      ['Regression', ['Linear regression', 40, 'Linear regression draws the best straight line through the points. Use it to predict a number, such as a house price.\n\nMean absolute error tells you how wrong the predictions are on average, in the same unit as the answer.']],
      ['Classification', ['Decision trees', 40, 'A decision tree asks a series of yes or no questions. It is easy to explain, but a deep tree can overfit.\n\nA random forest builds many trees and lets them vote, which gives more stable results.'], ['Precision and recall', 35, 'Accuracy can be misleading when one group is very small. Precision asks: of all the items we marked positive, how many were right? Recall asks: of all real positives, how many did we find?']],
      ['Better models', ['Features and tuning', 40, 'Good features often help more than a complex model. Create features from what you know about the problem.\n\nUse cross validation to compare settings, and touch the final test data only once.']],
    ],
    quizzes: [{ title: 'Model basics', timeLimitMin: 5, questions: [
      ['What is overfitting?', ['The model is too small', 'The model remembers training data and fails on new data', 'The data is too clean', 'The computer is slow'], 1, 'An overfitted model does well only on data it has already seen.'],
      ['Which problem is a regression problem?', ['Spam or not spam', 'Predicting a house price', 'Naming an animal in a photo', 'Grouping customers'], 1, 'Regression predicts a number.'],
    ] }],
    assignments: [['Predict house prices', 'Train a linear regression model and report the mean absolute error on test data.', 100, 40]],
  },
  {
    title: 'Cloud Computing Essentials', category: 'Cloud', level: 'Beginner', duration: '8 weeks', fee: 9000, trainer: 2,
    description: 'Learn how modern apps run in the cloud. Compare service types, plan storage and networks, and keep the monthly bill under control.',
    syllabus: ['Explain IaaS, PaaS and SaaS', 'Choose the right storage', 'Set up safe access', 'Estimate costs'],
    laps: [
      ['Cloud basics', ['Why the cloud', 20, 'Cloud computing means renting computers, storage and services over the internet. You pay for what you use and can grow or shrink at any time.'], ['Service models', 30, 'With IaaS you rent a machine and manage the software. With PaaS you bring only your code. With SaaS you use a finished application, such as web mail.']],
      ['Storage and networks', ['Object and block storage', 30, 'Object storage is best for files such as photos and backups. Block storage works like a hard disk for one machine. Pick by how the data is used.'], ['Private networks', 35, 'A private network separates your machines from the public internet. Put only the web server in the public part and keep the database in the private part.']],
      ['Security and cost', ['Access control', 30, 'Give every person and program only the access that is needed, and nothing more. This is called least privilege. Turn on two-step login for every admin account.'], ['Keeping costs low', 25, 'Set a budget alert on the first day. Stop machines that are not used at night and delete old disks.']],
    ],
    quizzes: [{ title: 'Service models', timeLimitMin: 4, questions: [
      ['You bring only your code. Which model is it?', ['IaaS', 'PaaS', 'SaaS', 'On-premise'], 1, 'In PaaS the provider manages the machine and the runtime.'],
      ['Where should a database normally be placed?', ['In the public network', 'In a private network', 'On a laptop', 'In the browser'], 1, 'A database should not be reachable from the open internet.'],
    ] }],
    assignments: [['Design a small cloud setup', 'Draw a setup for a college website with one web server, one database and backups. Explain your choices in half a page.', 50, 20]],
  },
  {
    title: 'Cybersecurity Starter', category: 'Cybersecurity', level: 'Beginner', duration: '6 weeks', fee: 0, trainer: 2,
    description: 'A free course on staying safe online and protecting the apps you build. Learn how common attacks are stopped, with safe practice tasks.',
    syllabus: ['Spot phishing', 'Use strong login methods', 'Protect web forms', 'Plan backups'],
    laps: [
      ['Safe habits', ['Passwords and two-step login', 20, 'Use a different long password for each site and keep them in a password manager. Two-step login protects you even when a password leaks.'], ['Spotting phishing', 25, 'Phishing messages create hurry: "your account closes today". Check the sender address and the real link before you click. When in doubt, open the site yourself.']],
      ['Safer web apps', ['Checking user input', 30, 'Never trust data from a form. Check type, length and format on the server, because checks in the browser can be skipped.'], ['Protecting accounts', 25, 'Hash passwords, limit login attempts and show the same message for a wrong email and a wrong password.']],
      ['Ready for problems', ['Backups that work', 20, 'Follow the 3-2-1 rule: three copies, on two kinds of storage, with one copy in another place. A backup is real only after you have tested restoring it.']],
    ],
    quizzes: [{ title: 'Safe or not', timeLimitMin: 4, questions: [
      ['Where must form data be checked?', ['Only in the browser', 'On the server', 'In the CSS', 'Nowhere'], 1, 'Browser checks can be skipped, so the server must always check.'],
      ['What does the 3-2-1 rule describe?', ['Password length', 'Backups', 'Network ports', 'Login attempts'], 1, 'Three copies, two kinds of storage, one in another place.'],
    ] }],
    assignments: [['Security checklist', 'Write a ten-point security checklist for a student project.', 20, 8]],
  },
  {
    title: 'UI and UX Design Basics', category: 'Design', level: 'Beginner', duration: '6 weeks', fee: 7500, trainer: 0,
    description: 'Design screens that people understand at first look. Practise layout, colour, type and quick user testing with small weekly tasks.',
    syllabus: ['Plan a user flow', 'Use spacing and type well', 'Choose colours with good contrast', 'Test with real users'],
    laps: [
      ['Start with people', ['User goals and flows', 25, 'Before drawing a screen, write what the user wants to finish. Then list the steps. Remove every step that does not help.']],
      ['Visual basics', ['Spacing and alignment', 30, 'Items that belong together should be close together. Use a small set of spacing sizes, such as 8, 16, 24 and 40, and stay with them.'], ['Colour and contrast', 30, 'Text needs strong contrast with its background. The WCAG guideline asks for a ratio of at least 4.5 to 1 for normal text. Never use colour alone to show an error.']],
      ['Test and improve', ['Five-minute user tests', 25, 'Give a person one task and stay silent. Note where the person stops or goes back. A few short tests show most of the big problems.']],
    ],
    quizzes: [{ title: 'Design eye', timeLimitMin: 4, questions: [
      ['How should related items be placed?', ['Far apart', 'Close together', 'In different colours', 'On different pages'], 1, 'Closeness shows that items belong together.'],
      ['What is the minimum contrast for normal text in WCAG AA?', ['2 to 1', '3 to 1', '4.5 to 1', '10 to 1'], 2, 'Normal text needs at least 4.5 to 1.'],
    ] }],
    assignments: [['Redesign a form', 'Choose a confusing form from daily life and redesign it. Submit a PDF or image with a short note.', 50, 20]],
  },
];

export const internshipContent = [
  { title: 'MERN Stack Developer', domain: 'Web Development', mode: 'hybrid', location: 'Mangaluru', payType: 'stipend', amount: 8000, durationWeeks: 12, seats: 6, mentor: 0, skills: ['React', 'Node.js', 'MongoDB', 'Git'], description: 'Work on a live web product with a small team. You will build React screens, connect them to Express APIs and review code with your mentor every week.' },
  { title: 'Data Analyst', domain: 'Data Science', mode: 'online', location: '', payType: 'stipend', amount: 6000, durationWeeks: 8, seats: 4, mentor: 1, skills: ['Python', 'pandas', 'SQL', 'Excel'], description: 'Turn raw sales data into clear weekly reports. You will clean data, write SQL queries and present one insight each week.' },
  { title: 'Cloud Support', domain: 'Cloud', mode: 'offline', location: 'Kasaragod', payType: 'unpaid', amount: 0, durationWeeks: 6, seats: 5, mentor: 2, skills: ['Linux', 'Networking'], description: 'Learn how a support team keeps servers healthy. You will watch dashboards, answer tickets and write short how-to guides.' },
  { title: 'UI Design Trainee', domain: 'Design', mode: 'online', location: '', payType: 'fee', amount: 2500, durationWeeks: 6, seats: 8, mentor: 0, skills: ['Figma', 'Wireframes'], description: 'A guided design program with weekly reviews. You will design one complete mobile app and prepare it for your portfolio.' },
];
