// Skyee icons (getskyee.com) by VK Industries
const make = (name) => ({ className = '', size, ...props }) => (
  <i className={`sky-icon sky-icon-${name} ${className}`} style={size ? { fontSize: size } : undefined} aria-hidden="true" {...props} />
);
export const BsArrowRight = make('arrow-right');
export const BsBoxArrowLeft = make('login');
export const BsBoxArrowRight = make('logout');
export const BsCheckCircleFill = make('check-circle-filled');
export const BsChevronDown = make('chevron-down');
export const BsExclamationCircleFill = make('alert-circle-filled');
export const BsEyeFill = make('eye-filled');
export const BsEyeSlashFill = make('eye-off');
export const BsGear = make('sliders');
export const BsHouse = make('home');
export const BsKeyFill = make('key-filled');
export const BsSearch = make('search');
export const BsShieldLockFill = make('shield-filled');
export const BsSpeedometer2 = make('grid');
export const BsTelephoneFill = make('phone-filled');
export const BsTranslate = make('globe');
export const BsVolumeMuteFill = make('volume');
export const BsVolumeUpFill = make('volume');
