const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const path = require('node:path');
const { test } = require('node:test');
const vm = require('node:vm');

const src = process.env.ROSE_WEBUI_SRC || path.join(__dirname, '../webui-overrides/src');
const read = file => readFileSync(path.join(src, file), 'utf8');
const api = read('apis/rose-bootc.js').replace(/^import .*;$/gm, '').replace(/^export /gm, '');
const variant = (type, v) => ({ type, v });

function loadApi(spawn, client) {
    return vm.runInNewContext(api + '\n;({ checkRoseEditionAvailable, setRoseEdition })', {
        cockpit: { spawn, variant },
        PayloadsClient: { instance: { client } },
        getActivePayload: async () => '/payload',
    });
}

for (const [edition, image] of Object.entries({
    standard: 'home-server-rose:10',
    hci: 'home-server-rose-hci:10',
    'standard-v2': 'home-server-rose:10-v2',
    'hci-v2': 'home-server-rose-hci:10-v2',
})) {
    test(edition + ' checks, installs and tracks the same stable image', async () => {
        const requests = [];
        const spawn = async args => {
            requests.push(args.at(-1));
            return args.includes('--head') ? '200' : '{"token":"test"}';
        };
        let configuration;
        const client = {
            async call(objectPath, dbusInterface, method, [, property, value]) {
                if (method === 'Set' && property === 'Configuration') {
                    assert.equal(objectPath, '/source');
                    configuration = value.v;
                    return;
                }
                const properties = { Sources: ['/source'], Type: 'BOOTC', Configuration: { stateroot: variant('s', 'os') } };
                assert.equal(method, 'Get');
                return [{ v: properties[property] }];
            },
        };
        const { checkRoseEditionAvailable, setRoseEdition } = loadApi(spawn, client);
        const [repo, tag] = image.split(':');
        const target = 'ghcr.io/home-server-project/' + image;
        await checkRoseEditionAvailable(edition);
        assert.equal(new URL(requests[0]).searchParams.get('scope'), 'repository:home-server-project/' + repo + ':pull');
        assert.equal(requests[1], 'https://ghcr.io/v2/home-server-project/' + repo + '/manifests/' + tag);
        assert.equal(await setRoseEdition(edition), target);
        assert.equal(configuration.sourceImgRef.v, 'registry:' + target);
        assert.equal(configuration.targetImgRef.v, target);
        assert.equal(configuration.stateroot.v, 'os');
    });
}

test('reject unknown selections and inaccessible manifests', async () => {
    const { checkRoseEditionAvailable, setRoseEdition } = loadApi(async args =>
        args.includes('--head') ? '404' : '{"token":"test"}');
    await assert.rejects(checkRoseEditionAvailable('standard'), /not found/);
    await assert.rejects(setRoseEdition('unknown'), /Unknown/);
    await assert.rejects(checkRoseEditionAvailable('constructor'), /Unknown/);
});

const installer = path.join(__dirname, '..');
test('Kickstart seeds only the default image and locks root, leaving accounts to the wizard', () => {
    const defaults = readFileSync(path.join(installer, 'interactive-defaults.ks'), 'utf8');
    const target = 'ghcr.io/home-server-project/home-server-rose:10';
    assert.equal(defaults.trim(), 'bootc --source-imgref registry:' + target + ' --target-imgref ' + target + '\nrootpw --lock');
    assert.doesNotMatch(readFileSync(path.join(installer, '90-rose.conf'), 'utf8'), /anaconda-screen-accounts/);
});

if (process.env.ROSE_WEBUI_SRC) {
    test('patched wizard uses the chosen wheel administrator and locks root', async () => {
        assert.match(read('components/steps.js'), /new PageAccounts\(args\)/);
        const form = read('components/users/Accounts.jsx');
        assert.match(form, /applyAccounts\(accounts\)/);
        assert.doesNotMatch(form, /<RootAccount|setSkipAccountCreation/);
        const helper = read('helpers/users.js').replace(/^import [\s\S]*?;$/gm, '').replace(/^export /gm, '');
        let users, locked, cleared;
        const apply = vm.runInNewContext(helper + '\n;applyAccounts', {
            cockpit: { variant },
            encryptUserPw: 'encrypt',
            python: { spawn: async (_, password) => {
                assert.equal(password, 'test input ! $');
                return 'mock-hash';
            } },
            setUsers: value => { users = value; },
            setIsRootAccountLocked: value => { locked = value; },
            clearRootPassword: () => { cleared = true; },
        });
        await apply({ userName: 'test-admin', password: 'test input ! $', isRootEnabled: false, skipAccountCreation: false });
        assert.equal(users[0].name.v, 'test-admin');
        assert.equal(users[0].password.v, 'mock-hash');
        assert.equal(users[0]['is-crypted'].v, true);
        assert.equal(users[0].groups.v.join(','), 'wheel');
        assert.ok(locked && cleared);
    });
}
