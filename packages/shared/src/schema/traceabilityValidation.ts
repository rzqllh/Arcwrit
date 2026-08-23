import {
  BasicBuildPack,
  JsonValue,
  ProBuildPack,
  Requirement,
} from "./buildPack";

function isJsonValueEqual(
  left: JsonValue | undefined,
  right: JsonValue,
): boolean {
  if (left === right) {
    return true;
  }
  if (left === undefined || left === null || right === null) {
    return false;
  }
  if (Array.isArray(left) || Array.isArray(right)) {
    return (
      Array.isArray(left) &&
      Array.isArray(right) &&
      left.length === right.length &&
      left.every((value, index) => isJsonValueEqual(value, right[index]))
    );
  }
  if (typeof left === "object" && typeof right === "object") {
    const leftKeys = Object.keys(left).sort();
    const rightKeys = Object.keys(right).sort();
    return (
      leftKeys.length === rightKeys.length &&
      leftKeys.every(
        (key, index) =>
          key === rightKeys[index] && isJsonValueEqual(left[key], right[key]),
      )
    );
  }
  return false;
}

export function validateTraceability(pack: BasicBuildPack | ProBuildPack) {
  const errors: string[] = [];
  const featureIds = new Set(
    pack.blueprint.nodes
      .filter((node) => node.type === "feature" || node.type === "subfeature")
      .map((node) => node.id),
  );
  const tasks = pack.delivery.tasks;
  const entities = new Set(
    pack.dataModel.entities.map((entity) => entity.name),
  );
  let requirements: Requirement[] = [];
  if (pack.meta.packLevel === "pro") {
    const proPack = pack as ProBuildPack;
    requirements = [
      ...proPack.businessRules,
      ...proPack.edgeCases,
      ...proPack.nonFunctionalRequirements,
      ...proPack.securityRequirements,
      ...proPack.privacyRequirements,
    ];
  }

  const phaseIds = new Set<string>();
  for (const phase of pack.delivery.phases) {
    if (phaseIds.has(phase.id)) {
      errors.push(`Duplicate delivery phase ID found: ${phase.id}`);
    }
    phaseIds.add(phase.id);
  }

  const taskIds = new Set<string>();
  for (const task of tasks) {
    if (taskIds.has(task.id)) {
      errors.push(`Duplicate task ID found: ${task.id}`);
    }
    taskIds.add(task.id);
    if (!phaseIds.has(task.phaseId)) {
      errors.push(
        `Task ${task.id} references undefined delivery phase ${task.phaseId}`,
      );
    }
  }

  for (const node of pack.blueprint.nodes) {
    if (!phaseIds.has(node.deliveryPhase)) {
      errors.push(
        `Blueprint node ${node.id} references undefined delivery phase ${node.deliveryPhase}`,
      );
    }
  }

  const requirementIds = new Set<string>();
  for (const requirement of requirements) {
    if (requirementIds.has(requirement.id)) {
      errors.push(`Duplicate requirement ID found: ${requirement.id}`);
    }
    requirementIds.add(requirement.id);

    for (const sourceFeatureId of requirement.sourceFeatureIds) {
      if (!featureIds.has(sourceFeatureId)) {
        errors.push(
          `Requirement ${requirement.id} references undefined feature ${sourceFeatureId}`,
        );
      }
    }
  }

  const requirementMap = new Map(
    requirements.map((requirement) => [requirement.id, requirement]),
  );
  const coveredFeatures = new Set<string>();

  for (const task of tasks) {
    if (task.sourceRequirementRefs.length === 0) {
      errors.push(`Task ${task.id} has no source requirement references`);
      continue;
    }

    for (const ref of task.sourceRequirementRefs) {
      if (featureIds.has(ref)) {
        coveredFeatures.add(ref);
        continue;
      }

      const requirement = requirementMap.get(ref);
      if (!requirement) {
        errors.push(
          `Task ${task.id} references undefined feature or requirement ${ref}`,
        );
        continue;
      }

      for (const sourceFeatureId of requirement.sourceFeatureIds) {
        if (featureIds.has(sourceFeatureId)) {
          coveredFeatures.add(sourceFeatureId);
        }
      }
    }
  }

  for (const featureId of featureIds) {
    if (!coveredFeatures.has(featureId)) {
      errors.push(`Feature/Subfeature ${featureId} has no associated tasks`);
    }
  }

  const mvpPhaseId = pack.delivery.phases[0]?.id;
  if (mvpPhaseId) {
    for (const node of pack.blueprint.nodes) {
      if (
        (node.type !== "feature" && node.type !== "subfeature") ||
        node.priority !== "must"
      ) {
        continue;
      }

      const nodeTasks = tasks.filter((task) =>
        task.sourceRequirementRefs.some((ref) => {
          if (ref === node.id) {
            return true;
          }
          return (
            requirementMap.get(ref)?.sourceFeatureIds.includes(node.id) ?? false
          );
        }),
      );
      if (
        nodeTasks.length > 0 &&
        !nodeTasks.some((task) => task.phaseId === mvpPhaseId)
      ) {
        errors.push(
          `MVP node ${node.id} (must) is scheduled only in later phases`,
        );
      }
    }
  }

  if (pack.meta.packLevel === "pro") {
    const proPack = pack as ProBuildPack;
    const behaviorIds = new Set<string>();
    for (const screen of proPack.screens) {
      for (const entity of screen.entitiesUsed) {
        if (!entities.has(entity)) {
          errors.push(`Screen ${screen.id} uses undefined entity ${entity}`);
        }
      }

      for (const behavior of screen.behaviors) {
        if (behaviorIds.has(behavior.id)) {
          errors.push(`Duplicate screen behavior ID found: ${behavior.id}`);
        }
        behaviorIds.add(behavior.id);
        for (const ref of behavior.sourceRequirementRefs) {
          if (!featureIds.has(ref) && !requirementMap.has(ref)) {
            errors.push(
              `Screen behavior ${behavior.id} references undefined feature or requirement ${ref}`,
            );
          }
        }
      }
    }

    const permissions = new Set<string>();
    const roleIds = new Set<string>();
    for (const assignment of proPack.permissions) {
      if (roleIds.has(assignment.roleId)) {
        errors.push(`Duplicate role ID found: ${assignment.roleId}`);
      }
      roleIds.add(assignment.roleId);

      const rolePermissionIds = new Set<string>();
      for (const permissionId of assignment.permissionIds) {
        if (rolePermissionIds.has(permissionId)) {
          errors.push(
            `Role ${assignment.roleId} contains duplicate permission ${permissionId}`,
          );
        }
        rolePermissionIds.add(permissionId);
        permissions.add(permissionId);
      }
    }

    for (const api of proPack.apiContracts) {
      for (const permission of api.permissions) {
        if (!permissions.has(permission)) {
          errors.push(
            `API ${api.endpoint} uses undefined permission ${permission}`,
          );
        }
      }
    }

    const dependencyEdges = new Set<string>();
    const taskGraph = new Map<string, string[]>(
      tasks.map((task) => [task.id, []]),
    );
    for (const dependency of proPack.delivery.taskDependencies) {
      const edgeKey = `${dependency.fromTaskId} -> ${dependency.toTaskId}`;
      if (dependencyEdges.has(edgeKey)) {
        errors.push(`Duplicate task dependency found: ${edgeKey}`);
      }
      dependencyEdges.add(edgeKey);

      if (dependency.fromTaskId === dependency.toTaskId) {
        errors.push(`Task dependency ${edgeKey} cannot be self-referential`);
      }
      if (!taskIds.has(dependency.fromTaskId)) {
        errors.push(
          `Task dependency ${edgeKey} references undefined task ${dependency.fromTaskId}`,
        );
      }
      if (!taskIds.has(dependency.toTaskId)) {
        errors.push(
          `Task dependency ${edgeKey} references undefined task ${dependency.toTaskId}`,
        );
      }
      if (
        dependency.fromTaskId !== dependency.toTaskId &&
        taskIds.has(dependency.fromTaskId) &&
        taskIds.has(dependency.toTaskId)
      ) {
        taskGraph.get(dependency.fromTaskId)?.push(dependency.toTaskId);
      }
    }

    const visitedTasks = new Set<string>();
    const activeTasks = new Set<string>();
    function taskDependencyHasCycle(taskId: string): boolean {
      if (activeTasks.has(taskId)) return true;
      if (visitedTasks.has(taskId)) return false;

      visitedTasks.add(taskId);
      activeTasks.add(taskId);
      for (const dependentTaskId of taskGraph.get(taskId) ?? []) {
        if (taskDependencyHasCycle(dependentTaskId)) return true;
      }
      activeTasks.delete(taskId);
      return false;
    }

    for (const task of tasks) {
      if (taskDependencyHasCycle(task.id)) {
        errors.push(`Task dependency cycle detected involving task ${task.id}`);
        break;
      }
    }

    const readinessIds = new Set<string>();
    for (const readinessCheck of proPack.delivery.readinessChecks) {
      if (readinessIds.has(readinessCheck.id)) {
        errors.push(`Duplicate readiness check ID found: ${readinessCheck.id}`);
      }
      readinessIds.add(readinessCheck.id);
      if (!taskIds.has(readinessCheck.taskId)) {
        errors.push(
          `Readiness check ${readinessCheck.id} references undefined task ${readinessCheck.taskId}`,
        );
      }
    }
  }

  for (const decision of pack.decisionRegister) {
    if (decision.state !== "confirmed") {
      continue;
    }
    for (const selection of decision.relatedSelections) {
      if (!isJsonValueEqual(decision.selectedValue, selection.value)) {
        errors.push(
          `Confirmed decision ${decision.id} is contradicted by ${selection.sourceRef}`,
        );
      }
    }
  }

  return {
    valid: errors.length === 0,
    errors,
  };
}
