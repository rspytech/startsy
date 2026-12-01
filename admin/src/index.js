import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import CustomRoute from './Route';
import { Provider } from 'react-redux';
import store from "./Redux/Store"
import "bootstrap/dist/css/bootstrap.min.css";
// Startsy theme (matches startsy.in). Imported last so it wins over Bootstrap.
import "./styles/style.css";
import "./styles/betaRating.css";
import "./styles/theme.css";

const root = ReactDOM.createRoot(document.getElementById('root'));
root.render(
    <Provider store={store}>
        <CustomRoute />
    </Provider>
);
