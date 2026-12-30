import React from "react";
import { createRoot } from "react-dom/client";
import App from "./App.jsx";
import "./style.css";
window.React = React;
createRoot(document.getElementById("root")).render(<App name="Test" year={2027} />);
