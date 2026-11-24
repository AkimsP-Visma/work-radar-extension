import { mount } from 'svelte';
import '../shared/styles.css';
import Dashboard from './Dashboard.svelte';

mount(Dashboard, { target: document.getElementById('app')! });
