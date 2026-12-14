# Sky CSS V2 integration — required source package

This repository is the PayBack V2 merge candidate, but it cannot truthfully claim to use the official getskyee.com library yet.

The supplied archives do not include any of the following:
- Official CSS framework distribution (`.css`, `.scss`, or npm package)
- Official icon CSS/SVG sprite/component package
- Exact icon class syntax and supported icon names
- Official component and utility class documentation
- CDN or package installation instructions and version pin

The domain could not be retrieved from the build environment. No guessed `sky-*` classes or third-party icon substitutions have been introduced.

## Existing dependencies still present
The VK V1 frontend currently imports Bootstrap CSS/JS and Bootstrap Icons from `client/src/main.jsx`; its source also uses `react-icons/bs` in the authentication and header components. These are intentionally retained in this candidate because removing them without the real replacement API would produce missing icons or broken layouts.

## Required next integration step
Add the official Skyee V2 distribution or provide its exact package/CDN and docs. Then migrate all icon usages and Bootstrap layout/component/utility usages, update the lockfile, and run the complete frontend build and visual regression checks at desktop, tablet, and mobile breakpoints.
