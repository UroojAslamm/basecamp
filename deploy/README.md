# Deployment

BaseCamp runs on an Oracle Cloud VM at https://basecamp.uroojaslam.me.

Every push to `main` runs `.github/workflows/deploy.yml`:

1. Lint, build, look for API keys in the browser bundle, and start the packaged app once.
2. Send the package to the VM over SSH.
3. The VM starts it and checks that it answers. If it does not, the VM goes back to the previous release and the workflow fails.
4. Check that the public site serves the new commit.

Pull requests only run step 1.

## First-time setup

1. **DNS:** add an `A` record named `basecamp` that points to the VM's public IPv4 address.
2. **Oracle firewall:** in the VM's subnet security list (or network security group), allow incoming TCP on ports 80 and 443 from `0.0.0.0/0`. Port 22 must also accept GitHub's servers, whose addresses change.
3. **VM:** copy `deploy/setup-vm.sh` to the VM and run `sudo bash setup-vm.sh`.
4. **GitHub:** add the three secrets that the script prints: `DEPLOY_HOST`, `DEPLOY_KNOWN_HOSTS` and `DEPLOY_SSH_KEY`.

Then open **Actions › Build and deploy › Run workflow**.

## A proxy in a container

If a container owns ports 80 and 443, run `sudo PROXY=external BIND=172.17.0.1 bash setup-vm.sh` and add the site to that proxy, pointing at `172.17.0.1:3100`. The app is not reachable from the internet on that port.

## Notes

- The deploy key can only send a release. It cannot open a shell on the VM.
- Never add `NEXT_PUBLIC_` API keys to the workflow. They would be readable in the browser.
- Logs: `sudo journalctl -u basecamp -n 100`
- Replace the deploy key: `sudo bash setup-vm.sh --rotate-key`, then update `DEPLOY_SSH_KEY`.
- Undo a bad change: revert its commit on `main`. The revert deploys like any other push.
