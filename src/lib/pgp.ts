// GitHub 에 등록된 GPG(PGP) 공개키를 빌드 시 가져온다.
// https://github.com/settings/keys 에 키를 올리면 다음 빌드부터 자동으로 블로그에 반영된다.
import { readKey } from 'openpgp';
import { GITHUB_USERNAME } from '../consts';

export interface PgpKey {
	/** -----BEGIN PGP PUBLIC KEY BLOCK----- 로 시작하는 공개키 원문 */
	armored: string;
	/** 대문자 40자리 지문 (4자리씩 띄어 쓴 형태) */
	fingerprint: string;
	/** 긴 키 ID (지문 끝 16자리) */
	keyId: string;
	/** 키에 들어 있는 사용자 ID 들 (이름 <메일>) */
	userIds: string[];
	created: Date;
	expires: Date | null;
}

let keyPromise: Promise<PgpKey | null> | undefined;

export const getPgpKey = () => (keyPromise ??= load());

async function load(): Promise<PgpKey | null> {
	try {
		const res = await fetch(`https://github.com/${GITHUB_USERNAME}.gpg`);
		if (!res.ok) throw new Error(`HTTP ${res.status}`);
		const armored = (await res.text()).trim();
		// 키가 없으면 GitHub 이 "hasn't uploaded any GPG keys" 안내만 담은 빈 블록을 준다.
		if (armored.includes("hasn't uploaded any GPG keys")) return null;

		const key = await readKey({ armoredKey: armored });
		const fp = key.getFingerprint().toUpperCase();
		const expiration = await key.getExpirationTime();
		return {
			armored,
			fingerprint: fp.match(/.{4}/g)!.join(' '),
			keyId: fp.slice(-16),
			userIds: key.getUserIDs(),
			created: key.getCreationTime(),
			expires: expiration instanceof Date ? expiration : null,
		};
	} catch (err) {
		console.warn(`[pgp] GitHub 공개키를 가져오지 못했습니다 (${(err as Error).message}). PGP 항목을 숨깁니다.`);
		return null;
	}
}
