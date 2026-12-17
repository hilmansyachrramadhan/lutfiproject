const params = new URLSearchParams(location.search);
export const KIOSK = params.get('kiosk') === '1';
export const FORCED = ['camera', 'video'].includes(params.get('mode')) ? params.get('mode') : KIOSK ? 'video' : null;
