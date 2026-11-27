import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildPublicProfileUrl,
  createSafeBackupPayload,
  extractYouTubeVideoId,
  getSafeYouTubeEmbedUrl,
  isLinkScheduledActive,
  isSafeExternalUrl,
  isSafeHttpUrl,
  isValidHexColor,
  isValidSlug,
  normalizeExternalUrl,
  normalizeSlug,
  validateMediaFile,
} from './validation';
import {
  DEFAULT_GENERAL,
  DEFAULT_LINKS,
  DEFAULT_MEDIA,
  DEFAULT_PROFILE,
  DEFAULT_THEME,
} from './defaultData';

test('slug validation accepts valid slugs and rejects invalid ones', () => {
  assert.equal(isValidSlug('venn'), true);
  assert.equal(isValidSlug('wazz-and-venn'), true);
  assert.equal(isValidSlug('wazz2026'), true);
  assert.equal(isValidSlug(''), false);
  assert.equal(isValidSlug('-venn'), false);
  assert.equal(isValidSlug('venn-'), false);
  assert.equal(isValidSlug('wazz--venn'), false);
  assert.equal(isValidSlug('WazzVenn'), false);
  assert.equal(isValidSlug('wazz_venn'), false);
  assert.equal(normalizeSlug('  Wazz & Venn! '), 'wazz-venn');
});

test('URL safety blocks javascript: and data: while allowing http/https and local assets', () => {
  assert.equal(isSafeExternalUrl('https://linkwazzandvenn.vercel.app/'), true);
  assert.equal(isSafeExternalUrl('http://localhost:3000'), true);
  assert.equal(isSafeExternalUrl('javascript:alert(1)'), false);
  assert.equal(isSafeExternalUrl('data:text/html,<script>alert(1)</script>'), false);
  assert.equal(isSafeHttpUrl('/src/assets/images/wazz_venn_avatar_1795786181139.jpg'), true);
  assert.equal(isSafeHttpUrl('/src/assets/../secret.txt'), false);
  assert.equal(normalizeExternalUrl('instagram.com/wazz'), 'https://instagram.com/wazz');
  assert.equal(normalizeExternalUrl('javascript:void(0)'), '');
});

test('YouTube embed validation extracts IDs safely and rejects non-YouTube URLs', () => {
  assert.equal(
    extractYouTubeVideoId('https://www.youtube.com/watch?v=jfKfPfyJRdk'),
    'jfKfPfyJRdk'
  );
  assert.equal(
    extractYouTubeVideoId('https://youtu.be/jfKfPfyJRdk?si=abc'),
    'jfKfPfyJRdk'
  );
  assert.equal(
    extractYouTubeVideoId('https://youtube.com/shorts/jfKfPfyJRdk'),
    'jfKfPfyJRdk'
  );
  assert.equal(
    getSafeYouTubeEmbedUrl('https://youtu.be/jfKfPfyJRdk'),
    'https://www.youtube-nocookie.com/embed/jfKfPfyJRdk'
  );
  assert.equal(getSafeYouTubeEmbedUrl('https://evil.example.com/embed/12345678901'), null);
});

test('media file validation checks allowed MIME types and file sizes', () => {
  assert.equal(validateMediaFile({ type: 'image/jpeg', size: 1024 * 500 }, 'photo').valid, true);
  assert.equal(validateMediaFile({ type: 'image/webp', size: 2 * 1024 * 1024 }, 'photo').valid, true);
  assert.equal(validateMediaFile({ type: 'image/svg+xml', size: 1024 }, 'photo').valid, false);
  assert.equal(validateMediaFile({ type: 'image/png', size: 6 * 1024 * 1024 }, 'photo').valid, false);
  assert.equal(validateMediaFile({ type: 'video/mp4', size: 10 * 1024 * 1024 }, 'video').valid, true);
  assert.equal(validateMediaFile({ type: 'video/mp4', size: 30 * 1024 * 1024 }, 'video').valid, false);
});

test('link scheduling respects start and end date windows', () => {
  const now = new Date('2026-11-27T12:00:00Z');
  assert.equal(
    isLinkScheduledActive(
      {
        isActive: true,
        url: 'https://example.com',
        startDate: '2026-11-20T00:00:00Z',
        endDate: '2026-12-01T00:00:00Z',
      },
      now
    ),
    true
  );
  assert.equal(
    isLinkScheduledActive(
      {
        isActive: true,
        url: 'https://example.com',
        startDate: '2026-12-01T00:00:00Z',
      },
      now
    ),
    false
  );
  assert.equal(
    isLinkScheduledActive(
      {
        isActive: true,
        url: 'https://example.com',
        endDate: '2026-11-25T00:00:00Z',
      },
      now
    ),
    false
  );
});

test('public URL builder and backup payload omit sensitive auth fields', () => {
  assert.equal(
    buildPublicProfileUrl('https://linkwazzandvenn.vercel.app', '', 'wazz-and-venn'),
    'https://linkwazzandvenn.vercel.app/'
  );
  assert.equal(
    buildPublicProfileUrl('https://linkwazzandvenn.vercel.app', '', 'venn'),
    'https://linkwazzandvenn.vercel.app/venn'
  );
  assert.equal(isValidHexColor('#6EB4FF'), true);
  assert.equal(isValidHexColor('red'), false);

  const backup = createSafeBackupPayload({
    profile: DEFAULT_PROFILE,
    theme: DEFAULT_THEME,
    general: DEFAULT_GENERAL,
    links: DEFAULT_LINKS,
    media: DEFAULT_MEDIA,
  });
  const json = JSON.stringify(backup);
  assert.equal(json.includes('password'), false);
  assert.equal(json.includes('token'), false);
  assert.equal(backup.links.length, DEFAULT_LINKS.length);
});
