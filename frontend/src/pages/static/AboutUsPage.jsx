import styles from './StaticPage.module.scss';

const AboutUsPage = () => (
  <div className={`page ${styles.static}`}>
    <h1>About Us</h1>
    <p>Spanish Poker Dice Platform is a student project built as part of IDG2100 Full-Stack Web Development at NTNU. The team:</p>
    <ul>
      <li><strong>Nicolai</strong> — Authentication, authorization, admin pages</li>
      <li><strong>Emil</strong> — Game logic, WebSocket, Web Components</li>
      <li><strong>Pose</strong> — Tournament system, UI/UX</li>
    </ul>
    <p>The platform is built with the MERN stack: MongoDB, Express, React, and Node.js.</p>
  </div>
);

export default AboutUsPage;
