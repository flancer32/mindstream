# Deployment Environment — MVP

- Path: `ctx/docs/environment/deployment.md`
- Template Version: `20260619`
- Changed: `20261215`

## Purpose

This document defines the **normative deployment form of the Mindstream MVP** as part of the product. It describes the invariant deployment model, component roles, and responsibility boundaries without moving into instructions, configurations, or operational procedures.

The deployment form is a binding environment constraint across execution environments, subject to the explicitly defined development and test exceptions.

## Deployment Status In The MVP

Within the MVP, the following is true:

- the Mindstream deployment model is **rigidly fixed**;
- deployment is a normative environment requirement, not an unrestricted operational choice;
- `dev` and `prod` differ by parameters and startup mode, but **not by deployment form**;
- the architectural form of the system does not depend on the execution environment.

## General Deployment Form

The Mindstream MVP is deployed in the form:

**Apache → Node.js application → PostgreSQL**

where Apache is the only external entry point and the Node.js application operates exclusively behind the proxy server.

## HTTPS Requirements

- HTTPS is a **mandatory condition** for product operation;
- access over plain HTTP without TLS is not allowed;
- TLS is the responsibility of the web server.

## Role Of Apache

Apache is a **mandatory MVP component** and the only external HTTPS entry point of the system.

In the MVP, Apache:

- proxies browser asset and API requests to the server application;
- enforces backend access policies, including filtering, limiting, and request modification;
- terminates TLS connections.

Apache is treated as a full reverse proxy with complete control over incoming HTTP request handling.

## Static Assets And Client Side

The Mindstream client side:

- uses static HTML, JavaScript, and CSS;
- does not use server-side rendering;
- does not use a build step;
- is served by the Node.js application behind Apache.

## API And Routing

There is **exactly one API namespace** in the MVP:

- `/api/*`

No other namespaces, API versions, service paths, or diagnostic paths exist.

Apache may arbitrarily modify API requests, including headers and routes, as long as the single public namespace `/api/*` is preserved.

## Node.js Application

The server side of Mindstream is implemented as a Node.js application.

Within the MVP, the following is true:

- the Node.js application serves browser assets and the JSON API;
- the application is not directly reachable from the external network;
- the application listens only on an internal interface intended for Apache in production; direct access is allowed only in dev or test contours and does not permit public direct access in production.

### Startup Modes

- In `prod`, the Node.js application runs in **cluster mode under PM2**.
- In `dev`, single-process execution without PM2 is allowed.

The choice of PM2 is fixed for the MVP as normative for production.

## Console Access And Tasks

The Mindstream codebase supports:

- starting the server application from the command line;
- running support and service tasks outside the HTTP context.

CLI access does not change the network or architectural deployment boundaries and does not imply external HTTP access to Node.js.

## Component Responsibility Boundaries

Within the MVP, the following is true:

- Apache terminates TLS and proxies and controls external HTTP requests.
- Node.js serves browser assets and the JSON API, runs server logic, and accesses PostgreSQL.
- The roles of these components do not directly overlap.

## Document Boundary

This document:

- contains no setup instructions;
- contains no commands, config files, or paths;
- does not define operational procedures;
- does not describe alternative deployment models;
- does not introduce cloud or network infrastructure requirements.

It defines **form**, not the implementation process.

## Summary

Apache is the external HTTPS entry point. The Node.js application serves the browser client and API behind it and accesses PostgreSQL.
