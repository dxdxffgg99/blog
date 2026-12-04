// /pgp.asc — 공개키 원문. GitHub 에 키가 없으면 만들지 않는다.
import type { APIRoute, GetStaticPaths } from 'astro';
import { getPgpKey } from '../lib/pgp';

export const getStaticPaths = (async () => ((await getPgpKey()) ? [{ params: { pgp: 'pgp' } }] : [])) satisfies GetStaticPaths;

export const GET: APIRoute = async () => {
	const key = await getPgpKey();
	return new Response(`${key!.armored}\n`, {
		headers: { 'Content-Type': 'application/pgp-keys; charset=utf-8' },
	});
};
